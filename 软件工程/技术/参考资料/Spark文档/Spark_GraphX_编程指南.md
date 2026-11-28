# Spark GraphX 编程指南

**原文链接**: https://spark.apache.org/docs/latest/graphx-programming-guide.html  
**文档版本**: Spark Latest (3.x)  
**翻译日期**: 2025-01-16

## 概述

GraphX 是 Apache Spark 中用于图计算和图并行计算的组件。在高层次上，GraphX 通过引入一个新的图抽象来扩展 Spark RDD：一个有向多重图，其中属性附加到每个顶点和边上。

为了支持图计算，GraphX 公开了一组基本运算符（例如 `subgraph`、`joinVertices` 和 `aggregateMessages`）以及一系列优化后的 Pregel API 变体。此外，GraphX 还包含了越来越多的图算法和构建器，以简化图分析任务。

## 入门指南

要开始使用 GraphX，首先需要导入相关的类：

```scala
import org.apache.spark.graphx._
import org.apache.spark.rdd.RDD
```

## 属性图

属性图是一个有向多重图，用户定义的对象附加到每个顶点和边上。有向多重图是一个有向图，它可能有多条平行的边共享相同的源顶点和目标顶点。支持平行边的能力简化了建模场景，其中可能存在相同顶点之间的多重关系（例如，同事和朋友）。

每个顶点由一个唯一的 64 位长整数标识符 (`VertexId`) 进行键控。GraphX 不对顶点标识符施加任何排序约束。同样，边具有相应的源和目标顶点标识符。

属性图通过顶点 (`VD`) 和边 (`ED`) 类型参数化，这些类型分别是与每个顶点和边关联的对象的类型。

```scala
class Graph[VD, ED] {
  val vertices: VertexRDD[VD]
  val edges: EdgeRDD[ED]
}
```

### 创建图

创建图的最基本方式是从顶点和边的 RDD 创建：

```scala
val users: RDD[(VertexId, (String, String))] =
  sc.parallelize(Seq(
    (3L, ("rxin", "student")),
    (7L, ("jgonzal", "postdoc")),
    (5L, ("franklin", "prof")),
    (2L, ("istoica", "prof"))
  ))

val relationships: RDD[Edge[String]] =
  sc.parallelize(Seq(
    Edge(3L, 7L, "collab"),
    Edge(5L, 3L, "advisor"),
    Edge(2L, 5L, "colleague"),
    Edge(5L, 7L, "pi")
  ))

val defaultUser = ("John Doe", "Missing")

val graph = Graph(users, relationships, defaultUser)
```

在上面的例子中，我们使用了 `Edge` 类。边有 `srcId` 和 `dstId` 对应于源和目标顶点标识符。此外，`Edge` 类有一个 `attr` 成员，存储边属性。

我们也可以使用图构建器，它可以从 RDD 中构建图：

```scala
// 从边的 RDD 构建图
val graph = Graph.fromEdges(relationships, defaultUser)

// 从边列表文件构建图
val graph = GraphLoader.edgeListFile(sc, "data/graphx/followers.txt")
```

## 图运算符

就像 RDD 有基本操作（如 `map`、`filter` 和 `reduceByKey`）一样，属性图也有一系列基本运算符，这些运算符采用用户定义的函数并产生具有转换后的属性和结构的新图。

### 属性运算符

像 RDD 的 `map` 一样，属性图包含以下运算符：

```scala
class Graph[VD, ED] {
  def mapVertices[VD2](map: (VertexId, VD) => VD2): Graph[VD2, ED]
  def mapEdges[ED2](map: Edge[ED] => ED2): Graph[VD, ED2]
  def mapTriplets[ED2](map: EdgeTriplet[VD, ED] => ED2): Graph[VD, ED2]
}
```

每个运算符都产生一个新图，其中顶点或边属性通过用户定义的 `map` 函数进行修改。

**示例：**

```scala
// 假设我们想构建一个年龄大于 30 的用户图
val olderGraph = graph.mapVertices { case (id, (name, age)) =>
  (name, age + 10)
}

// 或者我们想反转边属性
val reversedGraph = graph.mapEdges(e => e.attr.reverse)
```

### 结构运算符

GraphX 目前支持一组简单的常用结构运算符。以下是基本的结构运算符列表：

```scala
class Graph[VD, ED] {
  def reverse: Graph[VD, ED]
  def subgraph(
    epred: EdgeTriplet[VD,ED] => Boolean = (x => true),
    vpred: (VertexId, VD) => Boolean = ((v, d) => true))
    : Graph[VD, ED]
  def mask[VD2, ED2](other: Graph[VD2, ED2]): Graph[VD, ED]
  def groupEdges(merge: (ED, ED) => ED): Graph[VD, ED]
}
```

- **`reverse`**: 返回一个反转所有边方向的新图
- **`subgraph`**: 返回满足顶点和边谓词的子图
- **`mask`**: 通过返回包含输入图中也在另一个图中的顶点和边的图来构造子图
- **`groupEdges`**: 合并多重图中的平行边

**示例：**

```scala
// 创建一个只包含年龄大于 30 的用户和他们之间关系的子图
val olderGraph = graph.subgraph(vpred = (id, attr) => attr._2 > 30)

// 反转图
val reversedGraph = graph.reverse
```

### 连接运算符

在许多情况下，需要将外部数据（例如来自其他图或表的数据）与图合并。例如，我们可能有额外的用户属性要与现有图合并。为此，GraphX 提供了连接运算符：

```scala
class Graph[VD, ED] {
  def joinVertices[U](table: RDD[(VertexId, U)])(mapFunc: (VertexId, VD, U) => VD): Graph[VD, ED]
  def outerJoinVertices[U, VD2](other: RDD[(VertexId, U)])
      (mapFunc: (VertexId, VD, Option[U]) => VD2)
    : Graph[VD2, ED]
}
```

**示例：**

```scala
val newVertices = sc.parallelize(Seq(
  (3L, 25),
  (7L, 32)
))

// 使用新年龄更新图
val updatedGraph = graph.joinVertices(newVertices) {
  case (id, (name, _), newAge) => (name, newAge)
}
```

## 邻域聚合

许多图分析任务的关键步骤是聚合每个顶点邻域的信息。例如，我们可能想知道每个用户有多少个关注者，或者每个用户关注者的平均年龄。

### aggregateMessages

GraphX 中的核心聚合操作是 `aggregateMessages`。这个运算符将用户定义的 `sendMsg` 函数应用于图的每个边三元组，然后使用 `mergeMsg` 函数在其目标顶点聚合这些消息。

```scala
class Graph[VD, ED] {
  def aggregateMessages[A: ClassTag](
      sendMsg: EdgeContext[VD, ED, A] => Unit,
      mergeMsg: (A, A) => A,
      tripletFields: TripletFields = TripletFields.All)
    : VertexRDD[A]
}
```

**示例：计算每个用户的年长关注者数量和平均年龄**

```scala
// 计算年长关注者的数量和总年龄
val olderFollowers: VertexRDD[(Int, Double)] = graph.aggregateMessages[(Int, Double)](
  triplet => { // 发送消息函数
    if (triplet.srcAttr._2 > triplet.dstAttr._2) {
      // 如果源顶点年龄大于目标顶点，发送消息到目标顶点
      triplet.sendToDst((1, triplet.srcAttr._2.toDouble))
    }
  },
  // 合并消息函数
  (a, b) => (a._1 + b._1, a._2 + b._2)
)

// 计算平均年龄
val avgAgeOfOlderFollowers: VertexRDD[Double] =
  olderFollowers.mapValues { case (count, totalAge) =>
    totalAge / count
  }
```

## Pregel API

图本质上是递归数据结构，因为顶点的属性取决于其邻居的属性，而邻居的属性又取决于其自己的邻居的属性。因此，许多重要的图算法迭代地重新计算每个顶点的属性，直到达到固定点条件。

GraphX 实现了 Pregel API 的一个变体。在高层次上，GraphX 中的 Pregel 运算符是对 `aggregateMessages` 的批量同步并行消息抽象。

```scala
def pregel[A](
    initialMsg: A,
    maxIterations: Int = Int.MaxValue,
    activeDirection: EdgeDirection = EdgeDirection.Either)
  (vprog: (VertexId, VD, A) => VD,
   sendMsg: EdgeTriplet[VD, ED] => Iterator[(VertexId, A)],
   mergeMsg: (A, A) => A)
  : Graph[VD, ED]
```

**参数说明：**

- **`initialMsg`**: 在第一次迭代中发送给所有顶点的消息
- **`maxIterations`**: 运行 Pregel 的最大迭代次数
- **`activeDirection`**: 边的方向（入边、出边或两者）
- **`vprog`**: 顶点程序，处理消息并更新顶点值
- **`sendMsg`**: 消息函数，生成要发送的消息
- **`mergeMsg`**: 消息合并函数

**示例：单源最短路径**

```scala
val sourceId: VertexId = 0 // 源顶点

val initialGraph = graph.mapVertices((id, _) =>
  if (id == sourceId) 0.0 else Double.PositiveInfinity
)

val sssp = initialGraph.pregel(Double.PositiveInfinity)(
  // 顶点程序
  (id, dist, newDist) => math.min(dist, newDist),
  // 发送消息
  triplet => {
    if (triplet.srcAttr + triplet.attr < triplet.dstAttr) {
      Iterator((triplet.dstId, triplet.srcAttr + triplet.attr))
    } else {
      Iterator.empty
    }
  },
  // 合并消息
  (a, b) => math.min(a, b)
)
```

## 图算法

GraphX 包含一组图算法来简化分析任务。这些算法包含在 `org.apache.spark.graphx.lib` 包中，可以直接访问。

### PageRank

PageRank 衡量图中每个顶点的重要性，假设从 u 到 v 的边表示 v 的重要性的背书。

```scala
val ranks = graph.pageRank(0.0001).vertices
```

### 连通分量

连通分量算法用每个连通分量中编号最低的顶点的 ID 标记图的每个连通分量。

```scala
val cc = graph.connectedComponents().vertices
```

### 三角形计数

一个顶点是一个三角形的一部分，当它有两个相邻顶点，并且它们之间有一条边。GraphX 实现了一个三角形计数算法。

```scala
// 注意：图必须已经进行了规范化方向（canonical orientation）
val triCounts = graph.triangleCount().vertices
```

**完整示例：社交网络分析**

```scala
import org.apache.spark.graphx._
import org.apache.spark.graphx.lib._

// 加载用户和关注关系
val users: RDD[(VertexId, (String, String))] = ...
val followers: RDD[Edge[Int]] = ...

// 构建图
val graph = Graph(users, followers)

// 运行 PageRank
val ranks = graph.pageRank(0.0001).vertices

// 将 ranks 与用户名连接
val ranksByUsername = users.join(ranks).map {
  case (id, ((username, _), rank)) => (username, rank)
}

// 打印结果
println(ranksByUsername.collect().mkString("\n"))
```

## 图构建器

GraphX 提供了几种从 RDD 或磁盘上的边列表构建图的方法。

### Graph.apply

```scala
object Graph {
  def apply[VD, ED](
      vertices: RDD[(VertexId, VD)],
      edges: RDD[Edge[ED]],
      defaultVertexAttr: VD = null)
    : Graph[VD, ED]
}
```

### Graph.fromEdges

从边的 RDD 构建图，自动创建边提到的任何顶点，并将它们分配给默认值。

```scala
object Graph {
  def fromEdges[VD, ED](
      edges: RDD[Edge[ED]],
      defaultValue: VD)
    : Graph[VD, ED]
}
```

### GraphLoader.edgeListFile

从磁盘上的边列表加载图。每行应包含一对顶点 ID。跳过以 `#` 开头的注释行。

```scala
object GraphLoader {
  def edgeListFile(
      sc: SparkContext,
      path: String,
      canonicalOrientation: Boolean = false,
      numEdgePartitions: Int = -1)
    : Graph[Int, Int]
}
```

## 顶点和边 RDD

GraphX 公开存储在图中的顶点和边的 RDD 视图。然而，由于 GraphX 在优化的数据结构中维护顶点和边，这些数据结构提供了额外的功能。

### VertexRDD

`VertexRDD[A]` 扩展了 `RDD[(VertexId, A)]` 并添加了额外的约束，即每个 `VertexId` 只出现一次。

```scala
class VertexRDD[VD] extends RDD[(VertexId, VD)] {
  def mapValues[VD2](map: VD => VD2): VertexRDD[VD2]
  def mapValues[VD2](map: (VertexId, VD) => VD2): VertexRDD[VD2]
  def diff(other: VertexRDD[VD]): VertexRDD[VD]
  def leftJoin[VD2, VD3](other: RDD[(VertexId, VD2)])(f: (VertexId, VD, Option[VD2]) => VD3): VertexRDD[VD3]
}
```

### EdgeRDD

`EdgeRDD[ED]` 扩展了 `RDD[Edge[ED]]`，使用各种分区策略之一在块中组织边。

```scala
class EdgeRDD[ED] extends RDD[Edge[ED]] {
  def mapValues[ED2](map: Edge[ED] => ED2): EdgeRDD[ED2]
  def reverse: EdgeRDD[ED]
  def innerJoin[ED2, ED3](other: EdgeRDD[ED2])(f: (VertexId, VertexId, ED, ED2) => ED3): EdgeRDD[ED3]
}
```

## 性能优化

### 缓存和持久化

在 Spark 中，默认情况下 RDD 不会持久化在内存中。为了避免重新计算，在多次使用图时必须显式缓存它们：

```scala
graph.cache()
```

### TripletFields 优化

在 `aggregateMessages` 中，可以通过指定 `TripletFields` 来优化性能：

```scala
// 只需要源顶点属性
graph.aggregateMessages[Int](
  triplet => triplet.sendToDst(1),
  _ + _,
  TripletFields.Src
)
```

### 分区策略

GraphX 提供了多种图分区策略：

- **EdgePartition2D**: 二维分区
- **EdgePartition1D**: 一维分区
- **RandomVertexCut**: 随机顶点切割
- **CanonicalRandomVertexCut**: 规范随机顶点切割

```scala
val graph = Graph(vertices, edges).partitionBy(PartitionStrategy.EdgePartition2D)
```

## 最佳实践

1. **缓存中间结果**: 对于多次使用的图，使用 `.cache()` 或 `.persist()`
2. **使用 TripletFields**: 在 `aggregateMessages` 中指定需要的字段以减少通信开销
3. **选择合适的分区策略**: 根据图的特性选择分区策略
4. **避免不必要的 shuffle**: 尽可能使用结构化的运算符而不是通用的 RDD 操作
5. **使用 VertexRDD 和 EdgeRDD**: 这些优化的数据结构提供了更好的性能
6. **预处理图**: 在迭代算法之前对图进行规范化或分区

## 更多资源

- [GraphX 官方文档](https://spark.apache.org/docs/latest/graphx-programming-guide.html)
- [GraphX API 文档](https://spark.apache.org/docs/latest/api/scala/org/apache/spark/graphx/index.html)
- [Spark 编程指南](https://spark.apache.org/docs/latest/programming-guide.html)
