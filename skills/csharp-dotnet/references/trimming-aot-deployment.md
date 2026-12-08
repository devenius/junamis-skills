# Trimming, Native AOT and packaging

## Trimming

`<PublishTrimmed>true</PublishTrimmed>` removes unused IL from a **self-contained** publish. It is supported from .NET 6 onward and is not available for framework-dependent output.

Risk: the trimmer reasons statically. Unbounded reflection, late-bound serialisation, `Assembly.Load` and dynamic proxies can be removed or left without their targets. It emits warnings when it cannot prove safety.

Workflow:

1. Enable the trimmer and build in Release.
2. Read every IL2xxx warning; fix the code (source-generated serializers, explicit `DynamicallyAccessedMembers` annotations, direct references) before suppressing.
3. Publish and run the artifact through its real scenarios, including serialisation and plugin loading.
4. Keep a small set of justified suppressions with comments and owners.

## Native AOT

`<PublishAot>true</PublishAot>` plus `dotnet publish -r <rid> -c Release` produces a self-contained native executable. It implies trimming and single-file output, and needs a C/C++ toolchain (clang and build tools on Linux, the C++ workload on Windows, Xcode command line tools on macOS).

Benefits: fast startup, smaller memory, no runtime needed on the host, usable where JIT is not allowed.

Documented limitations:

- no dynamic loading (`Assembly.LoadFile`);
- no runtime code generation (`Reflection.Emit`);
- no C++/CLI, and no built-in COM on Windows;
- requires trimming, so trim incompatibilities apply;
- single-file incompatibilities apply;
- `System.Linq.Expressions` uses its interpreted form (slower);
- generic instantiations over structs are pre-generated, which can grow the binary;
- not every runtime library is fully annotated;
- diagnostics are limited;
- some ASP.NET Core features are unsupported.

Prerequisites and supported RIDs are listed by Microsoft; always publish for the machine you will run on, and remember a Linux binary needs an equal-or-newer Linux.

## AOT/trim analyzers

`<IsAotCompatible>true</IsAotCompatible>` (library projects) turns on the trim, single-file and AOT analyzers. It requires `net8.0` or later for AOT warnings; multi-target older frameworks with a modern one. `VerifyReferenceAotCompatibility` additionally checks that referenced assemblies carry the metadata (IL3058), but that metadata exists only for assemblies built against .NET 10+.

## Deployment shapes

| Shape | Artifact | Tradeoff |
|---|---|---|
| Framework-dependent | dll + runtimeconfig | smallest, needs a runtime |
| Self-contained | runtime included | larger, fewer host assumptions |
| Trimmed self-contained | reduced runtime | reflection risk |
| Native AOT | native executable | startup/size wins, feature limits |
| Single file | one file | extraction/size tradeoffs |
| Container | image | base image, ICU and user are part of behaviour |

## NuGet packaging

For SDK-style projects use `dotnet pack` with package properties (`PackageId`, `Version`, `Authors`, `Description`, `PackageLicenseExpression`, `RepositoryUrl`, `IncludeSymbols`). The package identifier must be unique on the target feed; dependencies are taken from the project references. Inspect the `.nupkg` (it is a zip) to confirm the `lib/<tfm>` layout, readme and symbols. For non-SDK projects the `.nuspec` is authored explicitly; see the NuGet documentation.

## Verification

```bash
dotnet publish <project> -c Release -r <rid>
# run the published artifact from its publish directory
dotnet pack <library> -c Release
```

Do not treat a successful compile as proof that trimming or AOT is safe. The completion criterion is the published artifact running its real workload.
