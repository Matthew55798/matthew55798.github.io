# Spark 安全

**原文链接**: https://spark.apache.org/docs/latest/security.html  
**文档版本**: Spark 4.3.0  
**翻译日期**: 2025-01-21

## 重要安全原则

⚠️ **安全功能默认未启用** - 对互联网或不受信任网络开放的集群需要手动配置。

Spark 支持：
- **认证** - 验证用户身份
- **加密** - 保护传输中的数据
- **访问控制列表（ACL）** - 授权控制
- **Kerberos 集成** - 企业级认证

安全功能因部署类型（YARN、Kubernetes、Standalone）而异。

## 认证

### RPC 认证

**基本配置**:
```properties
spark.authenticate=true
```

使用共享密钥机制进行身份验证。

**YARN 模式**:
- 自动为每个应用程序生成唯一密钥
- 通过安全的 Hadoop RPC 传播

**Kubernetes 模式**:
- 自动生成密钥
- 通过环境变量传播

**使用密钥文件**:
```properties
spark.authenticate.secret.file=/path/to/secret/file
```

### REST 提交认证

支持 JWT（JSON Web Token）：

```properties
spark.master.rest.filters=org.apache.spark.ui.JWSFilter
spark.master.rest.filter.params.secretKey=<shared-secret>
```

需要使用共享密钥签名的令牌。

## 加密

### SSL/TLS（推荐方法）

Spark 支持使用 Java Secure Sockets Extension (JSSE) 框架的 SSL/TLS。

**基本配置模式**:
```properties
${ns}.enabled=true
${ns}.protocol=TLS  # 或 TLSv1.2, TLSv1.3
${ns}.keyStore=/path/to/keystore
${ns}.keyStorePassword=password
${ns}.trustStore=/path/to/truststore
${ns}.trustStorePassword=password
```

**命名空间（ns）**:

| 命名空间 | 用途 |
|---------|------|
| `spark.ssl` | 所有组件的默认设置 |
| `spark.ssl.ui` | Web UI |
| `spark.ssl.standalone` | Standalone master/worker |
| `spark.ssl.historyServer` | 历史服务器 |
| `spark.ssl.rpc` | RPC 通信 |

**完整示例**:
```properties
spark.ssl.enabled=true
spark.ssl.protocol=TLSv1.3
spark.ssl.keyStore=/etc/spark/ssl/keystore.jks
spark.ssl.keyStorePassword=changeit
spark.ssl.keyPassword=changeit
spark.ssl.trustStore=/etc/spark/ssl/truststore.jks
spark.ssl.trustStorePassword=changeit
```

### 基于 AES 的加密（遗留）

**网络加密**:
```properties
spark.network.crypto.enabled=true
spark.network.crypto.authEngineVersion=2  # 推荐
spark.network.crypto.cipher=AES/GCM/NoPadding  # 推荐（认证加密）
```

**密码选项**:
- `AES/GCM/NoPadding` - 认证加密（推荐）
- `AES/CTR/NoPadding` - 仅加密（需要 `authEngineVersion=2`）

### 本地存储加密

保护写入磁盘的临时数据：

```properties
spark.io.encryption.enabled=true
spark.io.encryption.keySizeBits=128  # 或 192, 256
spark.io.encryption.keygen.algorithm=HmacSHA384
```

**涵盖范围**:
- Shuffle 文件
- 溢出文件
- 缓存数据
- 广播变量

## Web UI 安全

### 认证与访问控制

```properties
spark.acls.enable=true
spark.admin.acls=user1,user2
spark.admin.acls.groups=group1,group2
spark.ui.view.acls=user3,user4
spark.modify.acls=user5
```

**ACL 类型**:

| 配置 | 权限 |
|------|------|
| `spark.admin.acls` | 完全管理权限 |
| `spark.ui.view.acls` | 查看 UI |
| `spark.modify.acls` | 修改应用程序 |

### HTTP 安全头

```properties
# 禁用 XSS Auditor（推荐）
spark.ui.xXssProtection=0

# 启用内容类型选项
spark.ui.xContentTypeOptions.enabled=true

# HTTP 严格传输安全
spark.ui.strictTransportSecurity=max-age=31536000; includeSubDomains

# 内容安全策略
spark.ui.contentSecurityPolicy.enabled=true
spark.ui.contentSecurityPolicy=default-src 'self'; script-src 'self' 'unsafe-inline'
```

### 身份验证过滤器

自定义身份验证过滤器：

```properties
spark.ui.filters=com.example.CustomAuthFilter
spark.com.example.CustomAuthFilter.params=param1=value1,param2=value2
```

## Kerberos 集成

### 长时间运行的应用程序

**使用 Keytab**（推荐）:
```bash
spark-submit \
  --principal user@REALM \
  --keytab /path/to/user.keytab \
  --master yarn \
  --deploy-mode cluster \
  myapp.jar
```

**使用票据缓存**:
```properties
spark.kerberos.renewal.credentials=ccache
```

**配置说明**:
- Keytab 适用于无人值守应用程序
- 票据缓存适用于交互式会话
- Spark 自动续订 Kerberos 票据

### Hadoop 文件系统访问

```properties
spark.kerberos.access.hadoopFileSystems=hdfs://nn1:8032,hdfs://nn2:8032,s3a://bucket
```

预先为列出的文件系统获取委托令牌。

### 代理用户

以另一个用户身份提交：

```bash
spark-submit --proxy-user impersonated_user ...
```

**要求**:
- 提交用户必须有代理权限
- 在 Hadoop 配置中配置代理规则

### Kubernetes 中的 Kerberos

**方法 1: 本地 kinit 与 TGT**
```bash
kinit user@REALM
spark-submit --master k8s://... ...
```

**方法 2: 本地 Keytab**
```bash
spark-submit \
  --master k8s://... \
  --conf spark.kerberos.keytab=/path/to/keytab \
  --conf spark.kerberos.principal=user@REALM \
  --conf spark.kubernetes.kerberos.krb5.path=/etc/krb5.conf \
  ...
```

**方法 3: 预填充的 Kubernetes Secret**
```bash
spark-submit \
  --master k8s://... \
  --conf spark.kubernetes.kerberos.tokenSecret.name=spark-kerberos-secret \
  --conf spark.kubernetes.kerberos.tokenSecret.itemKey=hadoop-tokens \
  ...
```

## 网络端口

### Standalone 模式端口

| 组件 | 默认端口 | 配置 |
|------|---------|------|
| Master Web UI | 8080 | `spark.master.ui.port` |
| Worker Web UI | 8081 | `spark.worker.ui.port` |
| Master RPC | 7077 | `SPARK_MASTER_PORT` |
| REST API | 6066 | `spark.master.rest.port` |

### 所有模式的端口

| 组件 | 默认端口 | 配置 |
|------|---------|------|
| Application UI | 4040 | `spark.ui.port` |
| History Server | 18080 | `spark.history.ui.port` |
| Driver | 随机 | `spark.driver.port` |
| Block Manager | 随机 | `spark.blockManager.port` |

**防火墙配置注意事项**:
- Driver 和 Block Manager 端口是随机的
- 可以配置为固定端口或端口范围
- 确保 Executor 可以连接到 Driver 端口

## 凭证管理

### Hadoop 凭证提供程序

安全存储密码：

```bash
# 创建凭证
hadoop credential create spark.ssl.keyPassword \
  -value password \
  -provider jceks://hdfs@nn1:9001/user/spark/credentials.jceks
```

**在 Hadoop XML 中配置**:
```xml
<property>
  <name>hadoop.security.credential.provider.path</name>
  <value>jceks://hdfs@nn1:9001/user/spark/credentials.jceks</value>
</property>
```

**在 SparkConf 中配置**:
```scala
conf.set("hadoop.security.credential.provider.path",
         "jceks://hdfs@nn1:9001/user/spark/credentials.jceks")
```

**支持的密码**:
- `spark.ssl.keyPassword`
- `spark.ssl.keyStorePassword`
- `spark.ssl.trustStorePassword`
- `spark.authenticate.secret`

## 事件日志安全

**目录权限**:
```bash
# 创建具有 sticky bit 的日志目录
hdfs dfs -mkdir /var/log/spark
hdfs dfs -chmod 1777 /var/log/spark
```

权限 `drwxrwxrwxt` 确保：
- 所有用户可以写入
- 只有文件所有者可以删除自己的文件
- 其他用户无法读取

**配置**:
```properties
spark.eventLog.enabled=true
spark.eventLog.dir=hdfs://namenode/var/log/spark
```

## 安全最佳实践

### 1. 启用传输加密

**生产环境必须启用**:
```properties
# 使用 SSL/TLS（推荐）
spark.ssl.enabled=true
spark.ssl.protocol=TLSv1.3

# 或使用 AES（如果 SSL 不可用）
spark.network.crypto.enabled=true
spark.network.crypto.authEngineVersion=2
```

### 2. 启用 RPC 认证

```properties
spark.authenticate=true
spark.authenticate.secret.file=/secure/path/to/secret
```

**重要**: 使用 I/O 加密时必须启用 RPC 认证。

### 3. 保护 Web UI

```properties
spark.acls.enable=true
spark.ui.filters=org.apache.spark.ui.SparkUIAuthFilter
spark.ui.view.acls=authorized-users
```

### 4. 使用 Kerberos

对于企业环境：
```bash
spark-submit \
  --principal spark/hostname@REALM \
  --keytab /etc/security/keytabs/spark.keytab \
  ...
```

### 5. 加密本地存储

```properties
spark.io.encryption.enabled=true
spark.io.encryption.keySizeBits=256
```

### 6. 安全分发密钥库

在 YARN 上：
```bash
spark-submit \
  --files /local/keystore.jks#keystore.jks \
  --conf spark.ssl.keyStore=keystore.jks \
  ...
```

**注意**: 
- 使用安全的暂存区域（HDFS）
- 设置适当的文件权限
- 考虑使用加密的 HDFS

### 7. 审计和监控

- 启用事件日志进行审计
- 监控访问日志
- 设置告警以检测异常访问
- 定期审查安全配置

### 8. 网络隔离

- 使用防火墙规则限制访问
- 将 Spark 集群置于专用网络中
- 使用 VPN 进行远程访问
- 实施网络分段

## 安全检查清单

**部署前**:

- [ ] 启用 RPC 认证
- [ ] 配置 SSL/TLS 或 AES 加密
- [ ] 启用本地存储加密
- [ ] 设置 Web UI ACL
- [ ] 配置 Kerberos（如果需要）
- [ ] 保护事件日志目录
- [ ] 审查网络端口配置
- [ ] 实施凭证管理
- [ ] 配置安全的 HTTP 头
- [ ] 测试身份验证和授权

**运行时**:

- [ ] 监控访问日志
- [ ] 定期轮换密钥和凭证
- [ ] 审查和更新 ACL
- [ ] 监控安全告警
- [ ] 保持 Spark 和依赖项更新

## 常见安全问题

### 1. 未经授权的访问

**问题**: UI 对任何人开放  
**解决方案**: 启用 ACL 和身份验证

### 2. 数据泄露

**问题**: 网络流量未加密  
**解决方案**: 启用 SSL/TLS

### 3. 凭证暴露

**问题**: 密码在日志中可见  
**解决方案**: 使用凭证提供程序

### 4. Kerberos 票据过期

**问题**: 长时间运行的应用失败  
**解决方案**: 使用 keytab 进行自动续订

## 总结

Spark 安全性是多层次的：

1. **认证** - 验证身份
2. **加密** - 保护数据
3. **授权** - 控制访问
4. **审计** - 跟踪活动

根据您的威胁模型和合规要求选择适当的安全功能。在生产环境中，始终优先考虑安全性而不是便利性。
