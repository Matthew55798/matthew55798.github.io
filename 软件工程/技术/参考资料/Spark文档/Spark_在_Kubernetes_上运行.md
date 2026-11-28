# Spark 在 Kubernetes 上运行

**原文链接**: https://spark.apache.org/docs/latest/running-on-kubernetes.html  
**文档版本**: 4.3.0  
**翻译日期**: 2025-01-20

本文档介绍在 Kubernetes 集群上运行 Apache Spark，包括部署模式、配置和管理。

## 关键章节

### 安全性
- **用户身份**：Docker 镜像中默认 UID 为 185。可通过 Pod 模板使用 `runAsUser` 自定义，或使用 Pod Security Admission Controller
- **卷挂载**：`hostPath` 卷存在安全漏洞；使用 Pod Security Admission Controller 限制访问

### 前置要求
- Kubernetes 集群 >= 1.34
- kubectl 访问权限，能够列出、创建、编辑、删除 Pod
- Driver Pod 的服务账户凭证，用于创建 Pod、服务和 ConfigMap
- 配置 Kubernetes DNS
- 推荐：简单应用至少 3 个 CPU 和 4GB 内存

### 提交模式

**Cluster 模式**（最常用）：
```bash
./bin/spark-submit \
    --master k8s://https://<k8s-apiserver-host>:<k8s-apiserver-port> \
    --deploy-mode cluster \
    --name spark-pi \
    --class org.apache.spark.examples.SparkPi \
    --conf spark.executor.instances=5 \
    --conf spark.kubernetes.container.image=<spark-image> \
    local:///path/to/examples.jar
```

**Client 模式**：Driver 在集群外运行；Executor 在 Pod 中运行。需要仔细设置网络。

### Docker 镜像
构建自定义镜像：
```bash
./bin/docker-image-tool.sh -r <repo> -t my-tag build
./bin/docker-image-tool.sh -r <repo> -t my-tag push
```

针对 Python：
```bash
./bin/docker-image-tool.sh -r <repo> -t my-tag -p ./kubernetes/dockerfiles/spark/bindings/python/Dockerfile build
```

### 关键特性

**卷管理**：
- 支持 hostPath、emptyDir、nfs、persistentVolumeClaim
- PVC 配置示例：
```bash
spark.kubernetes.executor.volumes.persistentVolumeClaim.checkpointpvc.options.claimName=check-point-pvc-claim
spark.kubernetes.executor.volumes.persistentVolumeClaim.checkpointpvc.mount.path=/checkpoint
```

**按需 PVC**：
```bash
spark.kubernetes.executor.volumes.persistentVolumeClaim.data.options.claimName=OnDemand
spark.kubernetes.executor.volumes.persistentVolumeClaim.data.options.storageClass=gp
spark.kubernetes.executor.volumes.persistentVolumeClaim.data.options.sizeLimit=500Gi
```

**本地存储**：使用以 `spark-local-dir-` 开头的卷名用于 Shuffle 数据

**异构 Executor 管理**（4.x 新功能）：
- **ExecutorResizePlugin**：监控内存使用并就地增加容器限制
- **ExecutorPVCResizePlugin**：根据使用情况扩展 PVC 存储
- **恢复模式**：在 OOM 失败后分配单任务 Executor

```bash
--conf spark.plugins=org.apache.spark.scheduler.cluster.k8s.ExecutorResizePlugin
--conf spark.kubernetes.executor.resizeInterval=1m
```

**Pod 模板**：通过 YAML 文件定义自定义 Pod 规范：
```bash
--conf spark.kubernetes.driver.podTemplateFile=s3a://bucket/driver.yml
--conf spark.kubernetes.executor.podTemplateFile=s3a://bucket/executor.yml
```

### RBAC 配置
创建服务账户和角色绑定：
```bash
kubectl create serviceaccount spark
kubectl create clusterrolebinding spark-role --clusterrole=edit \
    --serviceaccount=default:spark --namespace=default
```

在提交时使用：
```bash
--conf spark.kubernetes.authenticate.driver.serviceAccountName=spark
```

### 重要配置

| 配置项 | 默认值 | 描述 |
|--------|--------|------|
| `spark.kubernetes.namespace` | `default` | Driver/Executor Pod 的命名空间 |
| `spark.kubernetes.container.image` | (无) | **必需** 容器镜像 |
| `spark.kubernetes.allocation.batch.size` | `20` | 每轮分配启动的 Pod 数 |
| `spark.kubernetes.executor.deleteOnTermination` | `true` | 终止时删除 Executor Pod |
| `spark.kubernetes.driver.ownPersistentVolumeClaim` | `true` | Driver 拥有按需 PVC |
| `spark.kubernetes.driver.reusePersistentVolumeClaim` | `true` | 在 Executor 之间重用 PVC |
| `spark.kubernetes.allocation.recoveryMode.enabled` | (无) | 启用 OOM 恢复模式 |

### 监控与调试

**访问日志**：
```bash
kubectl -n=<namespace> logs -f <driver-pod-name>
```

**端口转发到 UI**：
```bash
kubectl port-forward <driver-pod-name> 4040:4040
```

**UI 中的 Driver 日志**（Spark 4.0+）：
```bash
--conf spark.driver.log.localDir=/tmp
```

**终止应用程序**：
```bash
spark-submit --kill spark:spark-pi-1547948636094-driver \
    --master k8s://https://192.168.2.8:8443
```

### Spark Kubernetes Operator
使用自定义资源（SparkApp 和 SparkCluster）的替代声明式方法，可在以下地址获取：https://github.com/apache/spark-kubernetes-operator

## 资源发现脚本

对于 Kubernetes 上的自定义资源调度，用户必须指定一个**发现脚本**，该脚本在 Executor 启动时运行以发现可用资源。

关键要点：
- 示例脚本位置：`examples/src/main/scripts/getGpusResources.sh`
- 脚本必须具有执行权限
- 应具有受限权限以防止恶意修改
- 必须以 ResourceInformation 类格式（资源名称 + 资源地址数组）向 STDOUT 输出 JSON

## Kubernetes 上的资源级调度

### 1. 优先级调度
通过 Pod 模板使用 Kubernetes Pod 优先级，配置 `priorityClassName`：

```yaml
apiVersion: v1
Kind: Pod
metadata:
  labels:
    template-label-key: driver-template-label-value
spec:
  priorityClassName: system-node-critical
  containers:
  - name: test-driver-container
    image: will-be-overwritten
```

### 2. 自定义调度器
三个配置步骤：
1. 指定调度器名称：`spark.kubernetes.scheduler.name`
2. 通过 Pod 模板、标签、注解配置
3. 可选使用 `spark.kubernetes.{driver/executor}.pod.featureSteps`

### 3. Volcano 调度器集成
**前置要求：** Spark v3.3.0+ 和 Volcano v1.7.0+

**配置：**
```bash
--conf spark.kubernetes.scheduler.name=volcano
--conf spark.kubernetes.scheduler.volcano.podGroupTemplateFile=/path/to/podgroup-template.yaml
--conf spark.kubernetes.driver.pod.featureSteps=org.apache.spark.deploy.k8s.features.VolcanoFeatureStep
--conf spark.kubernetes.executor.pod.featureSteps=org.apache.spark.deploy.k8s.features.VolcanoFeatureStep
```

**PodGroup 模板示例：**
```yaml
apiVersion: scheduling.volcano.sh/v1beta1
kind: PodGroup
spec:
  minMember: 1
  minResources:
    cpu: "2"
    memory: "3Gi"
  priorityClassName: system-node-critical
  queue: default
```

### 4. Apache YuniKorn 调度器
**前置要求：** YuniKorn v1.9.0+

**配置：**
```bash
--conf spark.kubernetes.scheduler.name=yunikorn
--conf spark.kubernetes.driver.label.queue=root.default
--conf spark.kubernetes.executor.label.queue=root.default
--conf spark.kubernetes.driver.annotation.yunikorn.apache.org/app-id={{APP_ID}}
--conf spark.kubernetes.executor.annotation.yunikorn.apache.org/app-id={{APP_ID}}
```

## 阶段级调度

两种模式：
- **禁用动态分配：** 每个阶段不同的任务资源，相同的 Executor
- **启用动态分配：** 每个阶段不同的任务和 Executor 资源，需配置 `spark.dynamicAllocation.shuffleTracking.enabled`

**重要说明：**
- Pod 模板资源仅适用于基础默认配置文件，不适用于自定义 ResourceProfiles
- 由于 Shuffle 数据保留，Executor 空闲超时可能无法正常工作
- 如果没有可用资源，存在集群资源耗尽的风险
- 考虑配置 `spark.dynamicAllocation.shuffleTracking.timeout`

## 其他功能

本文档还包含以下章节的全面内容：
- IPv4/IPv6 支持
- 依赖管理
- Secrets 管理
- 自定义调度器（Volcano、YuniKorn）
- 阶段级调度
- 详尽的配置表
