# 9 Joins

Oracle Database provides several optimizations for joining row sets.

## About Joins

A **join** combines the output from exactly two row sources, such as tables or views, and returns one row source. The returned row source is the data set.

A join is characterized by multiple tables in the `WHERE` (non-ANSI) or `FROM ... JOIN` (ANSI) clause of a SQL statement. Whenever multiple tables exist in the `FROM` clause, Oracle Database performs a join.

A [join condition](glossary.md) compares two row sources using an expression. The join condition defines the relationship between the tables. If the statement does not specify a join condition, then the database performs a Cartesian join, matching every row in one table with every row in the other table.

> See Also:
> 
> -   "[Cartesian Joins](joins.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF30046) for a concise discussion of joins in Oracle SQL

### Join Trees

Typically, a join tree is represented as an upside-down tree structure.

As shown in the following graphic, `table1` is the left table, and `table2` is the right table. The optimizer processes the join from left to right. For example, if this graphic depicted a nested loops join, then `table1` is the outer loop, and `table2` is the inner loop.

Figure 9-1 Join Tree

![alt=Description of Figure 9-1 follows](.img/tgsql_tgsql_vm_086.png)  
[Description of "Figure 9-1 Join Tree"](img_text/tgsql_vm_086.md)

The input of a join can be the result set from a previous join. If the right child of every internal node of a join tree is a table, then the tree is a [left deep join tree](glossary.md), as shown in the following example. Most join trees are left deep joins.

Figure 9-2 Left Deep Join Tree

![alt=Description of Figure 9-2 follows](.img/tgsql_tgsql_vm_087.png)  
[Description of "Figure 9-2 Left Deep Join Tree"](img_text/tgsql_vm_087.md)

If the left child of every internal node of a join tree is a table, then the tree is called a [right deep join tree](glossary.md), as shown in the following diagram.

Figure 9-3 Right Deep Join Tree

![alt=Description of Figure 9-3 follows](.img/tgsql_tgsql_vm_088.png)  
[Description of "Figure 9-3 Right Deep Join Tree"](img_text/tgsql_vm_088.md)

If the left or the right child of an internal node of a join tree can be a join node, then the tree is called a [bushy join tree](glossary.md). In the following example, `table4` is a right child of a join node, `table1` is the left child of a join node, and `table2` is the left child of a join node.

Figure 9-4 Bushy Join Tree

![alt=Description of Figure 9-4 follows](.img/tgsql_tgsql_vm_089.png)  
[Description of "Figure 9-4 Bushy Join Tree"](img_text/tgsql_vm_089.md)

In yet another variation, both inputs of a join are the results of a previous join.

### How the Optimizer Executes Join Statements

The database joins pairs of row sources. When multiple tables exist in the `FROM` clause, the optimizer must determine which join operation is most efficient for each pair.

The optimizer must make the interrelated decisions shown in the following table.

Table 9-1 Join Operations

| Operation    | Explanation                                                                                                                                                                                                                                                                                                                                                              | To Learn More                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| Access paths | As for simple statements, the optimizer must choose an [access path](glossary.md) to retrieve data from each table in the join statement. For example, the optimizer might choose between a full table scan or an index scan..                                                                                                                                           | "[Optimizer Access Paths](optimizer-access-paths.md)" |
| Join methods | To join each pair of row sources, Oracle Database must decide how to do it. The "how" is the join method. The possible join methods are nested loop, sort merge, and hash joins. A Cartesian join requires one of the preceding join methods. Each join method has specific situations in which it is more suitable than the others.                                     | "[Join Methods](joins.md)"                            |
| Join types   | The join condition determines the join type. For example, an inner join retrieves only rows that match the join condition. An outer join retrieves rows that do not match the join condition.                                                                                                                                                                            | "[Join Types](joins.md)"                              |
| Join order   | To execute a statement that joins more than two tables, Oracle Database joins two tables and then joins the resulting row source to the next table. This process continues until all tables are joined into the result. For example, the database joins two tables, and then joins the result to a third table, and then joins this result to a fourth table, and so on. | N/A                                                   |

### How the Optimizer Chooses Execution Plans for Joins

When determining the join order and method, the optimizer goal is to reduce the number of rows early so it performs less work throughout the execution of the SQL statement.

The optimizer generates a set of execution plans, according to possible join orders, join methods, and available access paths. The optimizer then estimates the cost of each plan and chooses the one with the lowest cost. When choosing an execution plan, the optimizer considers the following factors:

-   The optimizer first determines whether joining two or more tables results in a row source containing at most one row.
    
    The optimizer recognizes such situations based on `UNIQUE` and `PRIMARY KEY` constraints on the tables. If such a situation exists, then the optimizer places these tables first in the join order. The optimizer then optimizes the join of the remaining set of tables.
    
-   For join statements with [outer join](glossary.md) conditions, the table with the outer join operator typically comes after the other table in the condition in the join order.
    
    In general, the optimizer does not consider join orders that violate this guideline, although the optimizer overrides this ordering condition in certain circumstances. Similarly, when a subquery has been converted into an [antijoin](glossary.md) or [semijoin](glossary.md), the tables from the subquery must come after those tables in the outer query block to which they were connected or correlated. However, hash antijoins and semijoins are able to override this ordering condition in certain circumstances.
    

The optimizer estimates the cost of a query plan by computing the estimated I/Os and CPU. These I/Os have specific costs associated with them: one cost for a single block I/O, and another cost for multiblock I/Os. Also, different functions and expressions have CPU costs associated with them. The optimizer determines the total cost of a query plan using these metrics. These metrics may be influenced by many initialization parameter and session settings at compile time, such as the `DB_FILE_MULTI_BLOCK_READ_COUNT` setting, system statistics, and so on.

For example, the optimizer estimates costs in the following ways:

-   The cost of a [nested loops join](glossary.md) depends on the cost of reading each selected row of the [outer table](glossary.md) and each of its matching rows of the [inner table](glossary.md) into memory. The optimizer estimates these costs using statistics in the data dictionary.
    
-   The cost of a [sort merge join](glossary.md) depends largely on the cost of reading all the sources into memory and sorting them.
    
-   The cost of a [hash join](glossary.md) largely depends on the cost of building a hash table on one of the input sides to the join and using the rows from the other side of the join to probe it.
    

Example 9-1 Estimating Costs for Join Order and Method

Conceptually, the optimizer constructs a matrix of join orders and methods and the cost associated with each. For example, the optimizer must determine how best to join the `date_dim` and `lineorder` tables in a query. The following table shows the possible variations of methods and orders, and the cost for each. In this example, a nested loops join in the order `date_dim`, `lineorder` has the lowest cost.

Table 9-2 Sample Costs for Join of date\_dim and lineorder Tables

| Join Method  | Cost of date\_dim, lineorder | Cost of lineorder, date\_dim |
| ------------ | ---------------------------- | ---------------------------- |
| Nested Loops | 39,480                       | 6,187,540                    |
| Hash Join    | 187,528                      | 194,909                      |
| Sort Merge   | 217,129                      | 217,129                      |

> See Also:
> 
> -   "[Introduction to Optimizer Statistics](optimizer-statistics-concepts.md)"
>     
> -   "[Influencing the Optimizer](influencing-the-optimizer.md)" for more information about optimizer hints
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10037) to learn about `DB_FILE_MULTIBLOCK_READ_COUNT`

## Join Methods

A join method is the mechanism for joining two row sources.

Depending on the statistics, the optimizer chooses the method with the lowest estimated cost. As shown in [Figure 9-5](joins.md), each join method has two children: the driving (also called outer) row source and the driven-to (also called inner) row source.

Figure 9-5 Join Method

![alt=Description of Figure 9-5 follows](.img/tgsql_tgsql_vm_080.png)  
[Description of "Figure 9-5 Join Method"](img_text/tgsql_vm_080.md)

### Nested Loops Joins

Nested loops join an outer data set to an inner data set.

For each row in the outer data set that matches the single-table predicates, the database retrieves all rows in the inner data set that satisfy the join predicate. If an index is available, then the database can use it to access the inner data set by rowid.

#### When the Optimizer Considers Nested Loops Joins

Nested loops joins are useful when the database joins small subsets of data, the database joins large sets of data with the optimizer mode set to `FIRST_ROWS`, or the join condition is an efficient method of accessing the inner table.

> Note:
> 
> The number of rows expected from the join is what drives the optimizer decision, not the size of the underlying tables. For example, a query might join two tables of a billion rows each, but because of the filters the optimizer expects data sets of 5 rows each.

In general, nested loops joins work best on small tables with indexes on the join conditions. If a row source has only one row, as with an equality lookup on a primary key value (for example, `WHERE employee_id=101`), then the join is a simple lookup. The optimizer always tries to put the smallest row source first, making it the driving table.

Various factors enter into the optimizer decision to use nested loops. For example, the database may read several rows from the outer row source in a batch. Based on the number of rows retrieved, the optimizer may choose either a nested loop or a hash join to the inner row source. For example, if a query joins `departments` to driving table `employees`, and if the predicate specifies a value in `employees.last_name`, then the database might read enough entries in the index on `last_name` to determine whether an internal threshold is passed. If the threshold is not passed, then the optimizer picks a nested loop join to `departments`, and if the threshold is passed, then the database performs a hash join, which means reading the rest of `employees`, hashing it into memory, and then joining to `departments`.

If the access path for the inner loop is not dependent on the outer loop, then the result can be a Cartesian product: for every iteration of the outer loop, the inner loop produces the same set of rows. To avoid this problem, use other join methods to join two independent row sources.

> See Also:
> 
> -   "[Table 19-2](influencing-the-optimizer.md)"
>     
> -   "[Adaptive Query Plans](query-optimizer-concepts.md)"

#### How Nested Loops Joins Work

Conceptually, nested loops are equivalent to two nested `for` loops.

For example, if a query joins `employees` and `departments`, then a nested loop in pseudocode might be:

```
FOR erow IN (select * from employees where X=Y) LOOP
  FOR drow IN (select * from departments where erow is matched) LOOP
    output values from erow and drow
  END LOOP
END LOOP
```

The inner loop is executed for every row of the outer loop. The `employees` table is the "outer" data set because it is in the exterior `for` loop. The outer table is sometimes called a driving table. The `departments` table is the "inner" data set because it is in the interior `for` loop.

A nested loops join involves the following basic steps:

1.  The optimizer determines the driving row source and designates it as the outer loop.
    
    The outer loop produces a set of rows for driving the join condition. The row source can be a table accessed using an index scan, a full table scan, or any other operation that generates rows.
    
    The number of iterations of the inner loop depends on the number of rows retrieved in the outer loop. For example, if 10 rows are retrieved from the outer table, then the database must perform 10 lookups in the inner table. If 10,000,000 rows are retrieved from the outer table, then the database must perform 10,000,000 lookups in the inner table.
    
2.  The optimizer designates the other row source as the inner loop.
    
    The outer loop appears before the inner loop in the execution plan, as follows:
    
    ```
    NESTED LOOPS 
      outer_loop
      inner_loop
    ```
    
3.  For every fetch request from the client, the basic process is as follows:
    
    1.  Fetch a row from the outer row source
        
    2.  Probe the inner row source to find rows that match the predicate criteria
        
    3.  Repeat the preceding steps until all rows are obtained by the fetch request
        
    
    Sometimes the database sorts rowids to obtain a more efficient buffer access pattern.
    

#### Nested Nested Loops

The outer loop of a nested loop can itself be a row source generated by a different nested loop.

The database can nest two or more outer loops to join as many tables as needed. Each loop is a data access method. The following template shows how the database iterates through three nested loops:

```
SELECT STATEMENT
  NESTED LOOPS 3
    NESTED LOOPS 2          - Row source becomes OUTER LOOP 3.1
      NESTED LOOPS 1        - Row source becomes OUTER LOOP 2.1
        OUTER LOOP 1.1
        INNER LOOP 1.2  
      INNER LOOP 2.2
    INNER LOOP 3.2
```

The database orders the loops as follows:

1.  The database iterates through `NESTED LOOPS 1`:
    
    ```
    NESTED LOOPS 1 
      OUTER LOOP 1.1
      INNER LOOP 1.2
    ```
    
    The output of `NESTED LOOP 1` is a row source.
    
2.  The database iterates through `NESTED LOOPS 2`, using the row source generated by `NESTED LOOPS 1` as its outer loop:
    
    ```
    NESTED LOOPS 2       
      OUTER LOOP 2.1         - Row source generated by NESTED LOOPS 1
      INNER LOOP 2.2
    ```
    
    The output of `NESTED LOOPS 2` is another row source.
    
3.  The database iterates through `NESTED LOOPS 3`, using the row source generated by `NESTED LOOPS 2` as its outer loop:
    
    ```
    NESTED LOOPS 3      
      OUTER LOOP 3.1         - Row source generated by NESTED LOOPS 2
      INNER LOOP 3.2
    ```
    

Example 9-2 Nested Nested Loops Join

Suppose you join the `employees` and `departments` tables as follows:

```
SELECT /*+ ORDERED USE_NL(d) */ e.last_name, e.first_name, d.department_name
FROM   employees e, departments d
WHERE  e.department_id=d.department_id
AND    e.last_name like 'A%';
```

The plan reveals that the optimizer chose two nested loops (Step 1 and Step 2) to access the data:

```
SQL_ID  ahuavfcv4tnz4, child number 0
-------------------------------------
SELECT /*+ ORDERED USE_NL(d) */ e.last_name, d.department_name FROM
employees e, departments d WHERE  e.department_id=d.department_id AND
 e.last_name like 'A%'
 
Plan hash value: 1667998133
 
----------------------------------------------------------------------------------
|Id| Operation                             |Name      |Rows|Bytes|Cost(%CPU)|Time|
----------------------------------------------------------------------------------
| 0| SELECT STATEMENT                      |             |  |   |5 (100)|        |
| 1|  NESTED LOOPS                         |             |  |   |       |        |
| 2|   NESTED LOOPS                        |             | 3|102|5   (0)|00:00:01|
| 3|    TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES   | 3| 54|2   (0)|00:00:01|
|*4|     INDEX RANGE SCAN                  | EMP_NAME_IX | 3|   |1   (0)|00:00:01|
|*5|    INDEX UNIQUE SCAN                  | DEPT_ID_PK  | 1|   |0   (0)|        |
| 6|   TABLE ACCESS BY INDEX ROWID         | DEPARTMENTS | 1| 16|1   (0)|00:00:01|
----------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   4 - access("E"."LAST_NAME" LIKE 'A%')
       filter("E"."LAST_NAME" LIKE 'A%')
   5 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

In this example, the basic process is as follows:

1.  The database begins iterating through the inner nested loop (Step 2) as follows:
    
    1.  The database searches the `emp_name_ix` for the rowids for all last names that begins with `A` (Step 4).
        
        For example:
        
        ```
        Abel,employees_rowid
        Ande,employees_rowid
        Atkinson,employees_rowid
        Austin,employees_rowid
        ```
        
    2.  Using the rowids from the previous step, the database retrieves a batch of rows from the `employees` table (Step 3). For example:
        
        ```
        Abel,Ellen,80
        Abel,John,50
        ```
        
        These rows become the outer row source for the innermost nested loop.
        
        The batch step is typically part of adaptive execution plans. To determine whether a nested loop is better than a hash join, the optimizer needs to determine many rows come back from the row source. If too many rows are returned, then the optimizer switches to a different join method.
        
    3.  For each row in the outer row source, the database scans the `dept_id_pk` index to obtain the rowid in `departments` of the matching department ID (Step 5), and joins it to the `employees` rows. For example:
        
        ```
        Abel,Ellen,80,departments_rowid
        Ande,Sundar,80,departments_rowid
        Atkinson,Mozhe,50,departments_rowid
        Austin,David,60,departments_rowid
        ```
        
        These rows become the outer row source for the outer nested loop (Step 1).
        
2.  The database iterates through the outer nested loop as follows:
    
    1.  The database reads the first row in outer row source.
        
        For example:
        
        ```
        Abel,Ellen,80,departments_rowid
        ```
        
    2.  The database uses the `departments` rowid to retrieve the corresponding row from `departments` (Step 6), and then joins the result to obtain the requested values (Step 1).
        
        For example:
        
        ```
        Abel,Ellen,80,Sales
        ```
        
    3.  The database reads the next row in the outer row source, uses the `departments` rowid to retrieve the corresponding row from `departments` (Step 6), and iterates through the loop until all rows are retrieved.
        
        The result set has the following form:
        
        ```
        Abel,Ellen,80,Sales
        Ande,Sundar,80,Sales
        Atkinson,Mozhe,50,Shipping
        Austin,David,60,IT
        ```
        

#### Current Implementation for Nested Loops Joins

Oracle Database 11g introduced a new implementation for nested loops that reduces overall latency for physical I/O.

When an index or a table block is not in the buffer cache and is needed to process the join, a physical I/O is required. The database can batch multiple physical I/O requests and process them using a vector I/O (array) instead of one at a time. The database sends an array of rowids to the operating system, which performs the read.

As part of the new implementation, two `NESTED LOOPS` join row sources might appear in the execution plan where only one would have appeared in prior releases. In such cases, Oracle Database allocates one `NESTED LOOPS` join row source to join the values from the table on the outer side of the join with the index on the inner side. A second row source is allocated to join the result of the first join, which includes the rowids stored in the index, with the table on the inner side of the join.

Consider the query in "[Original Implementation for Nested Loops Joins](joins.md)". In the current implementation, the execution plan for this query might be as follows:

```
-------------------------------------------------------------------------------------
| Id | Operation                    | Name              |Rows|Bytes|Cost%CPU| Time  |
-------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT             |                   | 19 | 722 |  3 (0)|00:00:01|
|  1 |  NESTED LOOPS                |                   |    |     |       |        |
|  2 |   NESTED LOOPS               |                   | 19 | 722 |  3 (0)|00:00:01|
|* 3 |    TABLE ACCESS FULL         | DEPARTMENTS       |  2 |  32 |  2 (0)|00:00:01|
|* 4 |    INDEX RANGE SCAN          | EMP_DEPARTMENT_IX | 10 |     |  0 (0)|00:00:01|
|  5 |   TABLE ACCESS BY INDEX ROWID| EMPLOYEES         | 10 | 220 |  1 (0)|00:00:01|
-------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
   3 - filter("D"."DEPARTMENT_NAME"='Marketing' OR "D"."DEPARTMENT_NAME"='Sales')
   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

In this case, rows from the `hr.departments` table form the outer row source (Step 3) of the inner nested loop (Step 2). The index `emp_department_ix` is the inner row source (Step 4) of the inner nested loop. The results of the inner nested loop form the outer row source (Row 2) of the outer nested loop (Row 1). The `hr.employees` table is the outer row source (Row 5) of the outer nested loop.

For each fetch request, the basic process is as follows:

1.  The database iterates through the inner nested loop (Step 2) to obtain the rows requested in the fetch:
    
    1.  The database reads the first row of `departments` to obtain the department IDs for departments named `Marketing` or `Sales` (Step 3). For example:
        
        ```
        Marketing,20
        ```
        
        This row set is the outer loop. The database caches the data in the PGA.
        
    2.  The database scans `emp_department_ix`, which is an index on the `employees` table, to find `employees` rowids that correspond to this department ID (Step 4), and then joins the result (Step 2).
        
        The result set has the following form:
        
        ```
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        ```
        
    3.  The database reads the next row of `departments`, scans `emp_department_ix` to find `employees` rowids that correspond to this department ID, and then iterates through the loop until the client request is satisfied.
        
        In this example, the database only iterates through the outer loop twice because only two rows from `departments` satisfy the predicate filter. Conceptually, the result set has the following form:
        
        ```
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        .
        .
        .
        Sales,80,employees_rowid
        Sales,80,employees_rowid
        Sales,80,employees_rowid
        .
        .
        .
        ```
        
        These rows become the outer row source for the outer nested loop (Step 1). This row set is cached in the PGA.
        
2.  The database organizes the rowids obtained in the previous step so that it can more efficiently access them in the cache.
    
3.  The database begins iterating through the outer nested loop as follows:
    
    1.  The database retrieves the first row from the row set obtained in the previous step, as in the following example:
        
        ```
        Marketing,20,employees_rowid
        ```
        
    2.  Using the rowid, the database retrieves a row from `employees` to obtain the requested values (Step 1), as in the following example:
        
        ```
        Michael,Hartstein,13000,Marketing
        ```
        
    3.  The database retrieves the next row from the row set, uses the rowid to probe `employees` for the matching row, and iterates through the loop until all rows are retrieved.
        
        The result set has the following form:
        
        ```
        Michael,Hartstein,13000,Marketing
        Pat,Fay,6000,Marketing
        John,Russell,14000,Sales
        Karen,Partners,13500,Sales
        Alberto,Errazuriz,12000,Sales
        .
        .
        .
        ```
        

In some cases, a second join row source is not allocated, and the execution plan looks the same as it did before Oracle Database 11g. The following list describes such cases:

-   All of the columns needed from the inner side of the join are present in the index, and there is no table access required. In this case, Oracle Database allocates only one join row source.
    
-   The order of the rows returned might be different from the order returned in releases earlier than Oracle Database 12c. Thus, when Oracle Database tries to preserve a specific ordering of the rows, for example to eliminate the need for an `ORDER BY` sort, Oracle Database might use the original implementation for nested loops joins.
    
-   The `OPTIMIZER_FEATURES_ENABLE` initialization parameter is set to a release before Oracle Database 11g. In this case, Oracle Database uses the original implementation for nested loops joins.
    

#### Original Implementation for Nested Loops Joins

In the current release, both the new and original implementation of nested loops are possible.

For an example of the original implementation, consider the following join of the `hr.employees` and `hr.departments` tables:

```
SELECT e.first_name, e.last_name, e.salary, d.department_name
FROM   hr.employees e, hr.departments d
WHERE  d.department_name IN ('Marketing', 'Sales')
AND    e.department_id = d.department_id;
```

In releases before Oracle Database 11g, the execution plan for this query might appear as follows:

```
-------------------------------------------------------------------------------------------
| Id  | Operation                   | Name              | Rows | Bytes |Cost (%CPU)|Time  |
-------------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT            |                   |   19 |   722 | 3  (0)| 00:00:01 |
|   1 |  TABLE ACCESS BY INDEX ROWID| EMPLOYEES         |   10 |   220 | 1  (0)| 00:00:01 |
|   2 |   NESTED LOOPS              |                   |   19 |   722 | 3  (0)| 00:00:01 |
|*  3 |    TABLE ACCESS FULL        | DEPARTMENTS       |    2 |    32 | 2  (0)| 00:00:01 |
|*  4 |    INDEX RANGE SCAN         | EMP_DEPARTMENT_IX |   10 |       | 0  (0)| 00:00:01 |
-------------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
   3 - filter("D"."DEPARTMENT_NAME"='Marketing' OR "D"."DEPARTMENT_NAME"='Sales')
   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

For each fetch request, the basic process is as follows:

1.  The database iterates through the loop to obtain the rows requested in the fetch:
    
    1.  The database reads the first row of `departments` to obtain the department IDs for departments named `Marketing` or `Sales` (Step 3). For example:
        
        ```
        Marketing,20
        ```
        
        This row set is the outer loop. The database caches the row in the PGA.
        
    2.  The database scans `emp_department_ix`, which is an index on the `employees.department_id` column, to find `employees` rowids that correspond to this department ID (Step 4), and then joins the result (Step 2).
        
        Conceptually, the result set has the following form:
        
        ```
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid