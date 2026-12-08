# Scaling and load balancing

## EC2 Auto Scaling

An Auto Scaling group has a minimum, desired and maximum size, and a launch template (or launch configuration). It replaces unhealthy instances, balances across the AZs you list, and can mix instance types and purchase options.

- **Health checks**: EC2 status checks find host problems; Elastic Load Balancing health checks find application problems. Enable ELB health checks when traffic matters, or an instance that fails its app check stays in service.
- **Scaling policies**: target tracking (keep a metric near a target), step scaling (react to alarm breaches), scheduled (known peaks), and predictive. Start with target tracking on a saturation metric.
- **Cooldowns and warm-up**: prevent flapping but slow reaction. Tune with observed scale-out time.
- **Instance refresh**: rolling replacement when the launch template or AMI changes; canary mode tests a small batch first.
- **Lifecycle hooks and scale-in protection**: drain or preserve state before termination.
- **Capacity rebalancing**: proactively replaces Spot instances at elevated interruption risk.

## ECS service autoscaling

Scales the desired task count on a target metric (CPU, memory, request count, queue depth). Pair with cluster capacity: if the cluster has no free capacity, service scaling stalls. Cluster Auto Scaling manages the EC2 capacity behind the cluster when you run on EC2.

## Lambda scaling

- **Concurrency**: each execution environment handles one request at a time by default (Lambda Managed Instances can serve multiple). Account and function concurrency limits apply; check the current values.
- **Reserved concurrency**: caps a function to protect downstreams; also removes it from the shared pool.
- **Provisioned concurrency**: pre-initializes environments to reduce cold starts, at extra cost.
- **Downstream protection**: use a queue (SQS) and batch/backoff rather than letting bursts overwhelm a database.

## Load balancing

- **ALB** is layer 7: listeners, rules, target groups, path/host routing, health checks. Good default for HTTP services.
- **NLB** is layer 4 for TCP/UDP and extreme performance; **GWLB** for appliances.
- **Target group health check** determines registration health; tune interval, timeout, thresholds and matcher to the app, not to hide a slow app.
- **Deregistration delay** drains connections during scale-in or deploy.
- **Cross-zone balancing** spreads across AZs; usually desirable, but cross-AZ data transfer has a cost.
- **Stickiness** helps stateful sessions but can unbalance targets; prefer stateless services.

## Diagnosis pattern

1. Is the target registered and passing health checks?
2. Does the security group and route allow the load balancer to reach it?
3. Is the app ready before the grace period ends?
4. Is the scaling metric actually saturated, or is it a proxy?
5. Is the bottleneck downstream (database, dependency), not compute?
