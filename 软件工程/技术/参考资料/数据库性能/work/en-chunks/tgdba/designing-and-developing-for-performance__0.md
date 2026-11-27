Optimal system performance begins with design and continues throughout the life of your system. Carefully consider performance issues during the initial design phase so that you can tune your system more easily during production.

This chapter contains the following sections:

-   [Oracle Methodology](designing-and-developing-for-performance.md)
    
-   [Understanding Investment Options](designing-and-developing-for-performance.md)
    
-   [Understanding Scalability](designing-and-developing-for-performance.md)
    
-   [System Architecture](designing-and-developing-for-performance.md)
    
-   [Application Design Principles](designing-and-developing-for-performance.md)
    
-   [Workload Testing, Modeling, and Implementation](designing-and-developing-for-performance.md)
    
-   [Deploying New Applications](designing-and-developing-for-performance.md)
    

# Oracle Methodology

System performance has become increasingly important as computer systems get larger and more complex as the Internet plays a bigger role in business applications. To accommodate this, Oracle has produced a performance methodology based on years of designing and performance experience. This methodology explains clear and simple activities that can dramatically improve system performance.

Performance strategies vary in their effectiveness, and systems with different purposes—such as operational systems and decision support systems—require different performance skills. This book examines the considerations that any database designer, administrator, or performance expert should focus their efforts on.

System performance is designed and built into a system. It does not just happen. Performance problems are usually the result of contention for, or exhaustion of, some system resource. When a system resource is exhausted, the system cannot scale to higher levels of performance. This new performance methodology is based on careful planning and design of the database, to prevent system resources from becoming exhausted and causing down-time. By eliminating resource conflicts, systems can be made scalable to the levels required by the business.

# Understanding Investment Options

With the availability of relatively inexpensive, high-powered processors, memory, and disk drives, there is a temptation to buy more system resources to improve performance. In many situations, new CPUs, memory, or more disk drives can indeed provide an immediate performance improvement. However, any performance increases achieved by adding hardware should be considered a short-term relief to an immediate problem. If the demand and load rates on the application continue to grow, then the chance of the same problem occurring soon is likely.

In other situations, additional hardware does not improve the system's performance at all. Poorly designed systems perform poorly no matter how much extra hardware is allocated. Before purchasing additional hardware, ensure that serialization or single threading is not occurring within the application. Long-term, it is generally more valuable to increase the efficiency of your application in terms of the number of physical resources used for each business transaction.

# Understanding Scalability

The word scalability is used in many contexts in development environments. The following section provides an explanation of scalability that is aimed at application designers and performance specialists.

This section covers the following topics:

-   [What is Scalability?](designing-and-developing-for-performance.md)
    
-   [System Scalability](designing-and-developing-for-performance.md)
    
-   [Factors Preventing Scalability](designing-and-developing-for-performance.md)
    

## What is Scalability?

Scalability is a system's ability to process more workload, with a proportional increase in system resource usage.

In a scalable system, if you double the workload, then the system uses twice as many system resources. This sounds obvious, but due to conflicts within the system, the resource usage might exceed twice the original workload.

Examples of poor scalability due to resource conflicts include the following:

-   Applications requiring significant concurrency management as user populations increase
    
-   Increased locking activities
    
-   Increased data consistency workload
    
-   Increased operating system workload
    
-   Transactions requiring increases in data access as data volumes increase
    
-   Poor SQL and index design resulting in a higher number of logical I/Os for the same number of rows returned
    
-   Reduced availability, because database objects take longer to maintain
    

An application is said to be unscalable if it exhausts a system resource to the point where no more throughput is possible when its workload is increased. Such applications result in fixed throughputs and poor response times.

Examples of resource exhaustion include the following:

-   Hardware exhaustion
    
-   Table scans in high-volume transactions causing inevitable disk I/O shortages
    
-   Excessive network requests, resulting in network and scheduling bottlenecks
    
-   Memory allocation causing paging and swapping
    
-   Excessive process and thread allocation causing operating system thrashing
    

This means that application designers must create a design that uses the same resources, regardless of user populations and data volumes, and does not put loads on the system resources beyond their limits.

## System Scalability

Applications that are accessible through the Internet have more complex performance and availability requirements.

Some applications are designed and written only for Internet use, but even typical back-office applications—such as a general ledger application—might require some or all data to be available online.

Characteristics of Internet age applications include the following:

-   Availability 24 hours a day, 365 days a year
    
-   Unpredictable and imprecise number of concurrent users
    
-   Difficulty in capacity planning
    
-   Availability for any type of query
    
-   Multitier architectures
    
-   Stateless middleware
    
-   Rapid development timescale
    
-   Minimal time for testing
    

The following figure illustrates the classic workload growth curve, with demand growing at an increasing rate. Applications must scale with the increase of workload and also when additional hardware is added to support increasing demand. Design errors can cause the implementation to reach its maximum, regardless of additional hardware resources or re-design efforts.

Figure 2-1 Workload Growth Curve

![alt=Description of Figure 2-1 follows](.img/tgdba_figure_021_workload_growth_curve.gif)  
[Description of "Figure 2-1 Workload Growth Curve"](img_text/figure_021_workload_growth_curve.md)

Applications are challenged by very short development timeframes with limited time for testing and evaluation. However, bad design typically means that you must later rearchitect and reimplement the system. If you deploy an application with known architectural and implementation limitations on the Internet, and if the workload exceeds the anticipated demand, then failure is a real possibility. From a business perspective, poor performance can mean a loss of customers. If Web users do not get a response in seven seconds, then the user's attention could be lost forever.

In many cases, the cost of re-designing a system with the associated downtime costs in migrating to new implementations exceeds the costs of properly building the original system. The moral of the story is simple: design and implement with scalability in mind from the start.

## Factors Preventing Scalability

When building applications, designers and architects should aim for as close to perfect scalability as possible. This is sometimes called linear scalability, where system throughput is directly proportional to the number of CPUs.

In the real world, linear scalability is impossible for reasons beyond a designer's control. However, making the application design and implementation as scalable as possible should ensure that current and future performance objectives can be achieved through expansion of hardware components and the evolution of CPU technology.

Factors that may prevent linear scalability include:

-   Poor application design, implementation, and configuration
    
    The application has the biggest impact on scalability. For example:
    
    -   Poor schema design can cause expensive SQL that do not scale.
        
    -   Poor transaction design can cause locking and serialization problems.
        
    -   Poor connection management can cause poor response times and unreliable systems.
        
    
    However, the design is not the only problem. The physical implementation of the application can be the weak link. For example:
    
    -   Systems can move to production environments with bad I/O strategies.
        
    -   The production environment could might different execution plans from those generated in testing.
        
    -   Memory-intensive applications that allocate a large amount of memory without much thought for freeing the memory at run time can cause excessive memory usage.
        
    -   Inefficient memory usage and memory leaks put a high stress on the operating virtual memory subsystem. This impacts performance and availability.
        
-   Incorrect sizing of hardware components
    
    Bad capacity planning of all hardware components is becoming less of a problem as relative hardware prices decrease. However, too much capacity can mask scalability problems as the workload is increased on a system.
    
-   Limitations of software components
    
    All software components have scalability and resource usage limitations. This applies to application servers, database servers, and operating systems. Application design should not place demands on the software beyond what it can handle.
    
-   Limitations of hardware components
    
    Hardware is not perfectly scalable. Most multiprocessor computers can get close to linear scaling with a finite number of CPUs, but after a certain point each additional CPU can increase performance overall, but not proportionately. There might come a time when an additional CPU offers no increase in performance, or even degrades performance. This behavior is very closely linked to the workload and the operating system setup.
    
    > Note:
    > 
    > These factors are based on Oracle Server Performance group's experience of tuning unscalable systems.
    

# System Architecture

There are two main parts to a system's architecture:

-   [Hardware and Software Components](designing-and-developing-for-performance.md)
    
-   [Configuring the Right System Architecture for Your Requirements](designing-and-developing-for-performance.md)
    

## Hardware and Software Components

A system architecture mainly contains hardware and software components.

-   [Hardware Components](designing-and-developing-for-performance.md)
    
-   [Software Components](designing-and-developing-for-performance.md)
    

### Hardware Components

Today's designers and architects are responsible for sizing and capacity planning of hardware at each tier in a multitier environment. It is the architect's responsibility to achieve a balanced design. This is analogous to a bridge designer who must consider all the various payload and structural requirements for the bridge. A bridge is only as strong as its weakest component. As a result, a bridge is designed in balance, such that all components reach their design limits simultaneously.

The following are the main hardware components of a system.

CPU

There can be one or more CPUs, and they can vary in processing power from simple CPUs found in hand-held devices to high-powered server CPUs. Sizing of other hardware components is usually a multiple of the CPUs on the system.

Memory

Database and application servers require considerable amounts of memory to cache data and avoid time-consuming disk access.

I/O Subsystem

The I/O subsystem can vary between the hard disk on a client PC and high performance disk arrays. Disk arrays can perform thousands of I/Os each second and provide availability through redundancy in terms of multiple I/O paths and hot pluggable mirrored disks.

Network

All computers in a system are connected to a network, from a modem line to a high speed internal LAN. The primary concerns with network specifications are bandwidth (volume) and latency (speed).

### Software Components

The same way computers have common hardware components, applications have common functional components. By dividing software development into functional components, it is possible to better comprehend the application design and architecture. Some components of the system are performed by existing software bought to accelerate application implementation, or to avoid re-development of common components.

The difference between software components and hardware components is that while hardware components only perform one task, a piece of software can perform the roles of various software components. For example, a disk drive only stores and retrieves data, but a client program can manage the user interface and perform business logic.

Most applications involve the following software components:

User Interface

This component is the most visible to application users, and includes the following functions:

-   Displaying the screen to the user
    
-   Collecting user data and transferring it to business logic
    
-   Validating data entry
    
-   Navigating through levels or states of the application
    

Business Logic

This component implements core business rules that are central to the application function. Errors made in this component can be very costly to repair. This component is implemented by a mixture of declarative and procedural approaches. An example of a declarative activity is defining unique and foreign keys. An example of procedure-based logic is implementing a discounting strategy.

Common functions of this component include:

-   Moving a data model to a relational table structure
    
-   Defining constraints in the relational table structure
    
-   Coding procedural logic to implement business rules
    

Resources for Managing User Requests

This component is implemented in all pieces of software. However, there are some requests and resources that can be influenced by the application design and some that cannot.

In a multiuser application, most resource allocation by user requests are handled by the database server or the operating system. However, in a large application where the number of users and their usage pattern is unknown or growing rapidly, the system architect must be proactive to ensure that no single software component becomes overloaded and unstable.

Common functions of this component include:

-   Connection management with the database
    
-   Executing SQL efficiently (cursors and SQL sharing)
    
-   Managing client state information
    
-   Balancing the load of user requests across hardware resources
    
-   Setting operational targets for hardware and software components
    
-   Persistent queuing for asynchronous execution of tasks
    

Data and Transactions

This component is largely the responsibility of the database server and the operating system.

Common functions of this component include:

-   Providing concurrent access to data using locks and transactional semantics
    
-   Providing optimized access to the data using indexes and memory cache
    
-   Ensuring that data changes are logged in the event of a hardware failure
    
-   Enforcing any rules defined for the data
    

## Configuring the Right System Architecture for Your Requirements

Configuring the initial system architecture is a largely iterative process. System architects must satisfy the system requirements within budget and schedule constraints. If the system requires interactive users transacting business-making decisions based on the contents of a database, then user requirements drive the architecture. If there are few interactive users on the system, then the architecture is process-driven.

Examples of interactive user applications:

-   Accounting and bookkeeping applications
    
-   Order entry systems
    
-   Email servers
    
-   Web-based retail applications
    
-   Trading systems
    

Examples of process-driven applications:

-   Utility billing systems
    
-   Fraud detection systems
    
-   Direct mail
    

In many ways, process-driven applications are easier to design than multiuser applications because the user interface element is eliminated. However, because the objectives are process-oriented, system architects not accustomed to dealing with large data volumes and different success factors can become confused. Process-driven applications draw from the skills sets used in both user-based applications and data warehousing. Therefore, this book focuses on evolving system architectures for interactive users.

> Note:
> 
> Generating a system architecture is not a deterministic process. It requires careful consideration of business requirements, technology choices, existing infrastructure and systems, and actual physical resources, such as budget and manpower.

The following questions should stimulate thought on system architecture, though they are not a definitive guide to system architecture. These questions demonstrate how business requirements can influence the architecture, ease of implementation, and overall performance and availability of a system. For example:

-   How many users must the system support?
    
    Most applications fall into one of the following categories:
    
    -   Very few users on a lightly-used or exclusive computer
        
        For this type of application, there is usually one user. The focus of the application design is to make the single user as productive as possible by providing good response time, yet make the application require minimal administration. Users of these applications rarely interfere with each other and have minimal resource conflicts.
        
    -   A medium to large number of users in a corporation using shared applications
        
        For this type of application, the users are limited by the number of employees in the corporation actually transacting business through the system. Therefore, the number of users is predictable. However, delivering a reliable service is crucial to the business. The users must share a resource, so design efforts must address response time under heavy system load, escalation of resource for each session usage, and room for future growth.
        
    -   An infinite user population distributed on the Internet
        
        For this type of application, extra engineering effort is required to ensure that no system component exceeds its design limits. This creates a bottleneck that halts or destabilizes the system. These applications require complex load balancing, stateless application servers, and efficient database connection management. In addition, use statistics and governors to ensure that the user receives feedback if the database cannot satisfy their requests because of system overload.
        
-   What will be the user interaction method?
    
    The choices of user interface range from a simple Web browser to a custom client program.
    
-   Where are the users located?
    
    The distance between users influences how the application is engineered to cope with network latencies. The location also affects which times of the day are busy, when it is impossible to perform batch or system maintenance functions.
    
-   What is the network speed?
    
    Network speed affects the amount of data and the conversational nature of the user interface with the application and database servers. A highly conversational user interface can communicate with back-end servers on every key stroke or field level validation. A less conversational interface works on a screen-sent and a screen-received model. On a slow network, it is impossible to achieve high data entry speeds with a highly conversational user interface.
    
-   How much data will the user access, and how much of that data is largely read only?
    
    The amount of data queried online influences all aspects of the design, from table and index design to the presentation layers. Design efforts must ensure that user response time is not a function of the size of the database. If the application is largely read only, then replication and data distribution to local caches in the application servers become a viable option. This also reduces workload on the core transactional server.
    
-   What is the user response time requirement?
    
    Consideration of the user type is important. If the user is an executive who requires accurate information to make split second decisions, then user response time cannot be compromised. Other types of users, such as users performing data entry activities, might not need such a high level of performance.
    
-   Do users expect 24 hour service?
    
    This is mandatory for today's Internet applications where trade is conducted 24 hours a day. However, corporate systems that run in a single time zone might be able to tolerate after-hours downtime. You can use this after-hours downtime to run batch processes or to perform system administration. In this case, it might be more economic not to run a fully-available system.
    
-   Must all changes be made in real time?
    
    It is important to determine whether transactions must be executed within the user response time, or if they can be queued for asynchronous execution.
    

The following are secondary questions, which can also influence the design, but really have more impact on budget and ease of implementation. For example:

-   How big will the database be?
    
    This influences the sizing of the database server. On servers with a very large database, it might be necessary to have a bigger computer than dictated by the workload. This is because the administration overhead with large databases is largely a function of the database size. As tables and indexes grow, it takes proportionately more CPUs to allow table reorganizations and index builds to complete in an acceptable time limit.
    
-   What is the required throughput of business transactions?
    
-   What are the availability requirements?
    
-   Do skills exist to build and administer this application?
    
-   What compromises are forced by budget constraints?
    
