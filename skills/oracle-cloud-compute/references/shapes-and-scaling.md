# Shapes and scaling

Load when you size an instance, choose an image or boot volume, or plan autoscaling.

## Shape families (verify availability per region and AD)

| Family | Examples from the Shapes page | Use |
|---|---|---|
| Standard VM (flexible) | `VM.Standard.E4.Flex`, `VM.Standard.E5.Flex`, `VM.Standard.E6.Flex` | General AMD workloads |
| Standard VM (Intel) | `VM.Standard3.Flex`, `VM.Optimized3.Flex` | Higher clock or optimized workloads |
| Standard VM (Arm) | `VM.Standard.A1.Flex`, `VM.Standard.A2.Flex`, `VM.Standard.A4.Flex` | Price/performance; confirm image architecture |
| Dense I/O | `VM.DenseIO.E4.Flex`, `VM.DenseIO.E5.Flex` | Local NVMe for databases and big data |
| GPU | `VM.GPU.A10.*`, `BM.GPU.*` | Accelerated work; check framework support |
| Bare metal | `BM.Standard.*`, `BM.DenseIO.*`, `BM.GPU.*` | Full hardware, RDMA, HPC |

The exact shape list is dynamic. Run:

```bash
oci compute shape list --compartment-id <c> --availability-domain <ad>
```

## OCPU versus vCPU

- x86: 1 OCPU = 2 vCPUs.
- Arm A1: 1 OCPU = 1 core.
- Arm A2/A4: 1 OCPU = 2 cores.

Do not compare a 4-OCPU x86 VM with a 4-OCPU A1 VM as if they were equal core counts.

## Sizing method

1. Measure or estimate peak CPU, memory, disk IOPS and network throughput.
2. Choose a flexible shape and set OCPU for CPU/network, memory separately.
3. Remember network bandwidth scales with OCPU on most flexible shapes, so a memory-heavy, OCPU-light choice can bottleneck.
4. Leave headroom for the OS, agents and bursts, but do not double every number "just in case".
5. Revisit after real load; flex shapes exist so you can resize.

## Boot volume and images

- Match the image to the architecture (Arm versus x86).
- Flexible shapes need images published after the shape existed; custom images must declare flexible-shape compatibility and be tested.
- Size the boot volume for image, logs, container images and swap. Growing the volume later may need guest-OS partition work.
- Decide **preserve boot volume on termination** deliberately. Preserving by default accumulates orphaned volumes; deleting by default risks data loss.

## Scaling patterns

| Pattern | Mechanism | Watch |
|---|---|---|
| Manual vertical | Resize shape OCPU/memory | Some shapes need a stop; reboot window |
| Instance pool | Instance configuration plus pool size | Drift between configuration and live instances |
| Pool autoscaling | Metric or schedule policy with min/max | Runaway cost without a ceiling |
| OKE node autoscaling | Node pool autoscaler / cluster autoscaler | Pod resource requests must be accurate |
| Pod autoscaling | HPA, VPA, KEDA | Needs metrics server and node headroom |
| Functions | Automatic | Concurrency limits and cold start |

Define trigger, minimum, maximum, cooldown and who owns the alarm. An autoscaler without a maximum is a budget incident.

## Capacity caution

A shape that appears in the catalog may still fail to launch with out-of-capacity. A1 Arm capacity is commonly constrained. Plan a fallback AD or shape rather than retrying the same request.
