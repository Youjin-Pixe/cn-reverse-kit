---
name: 反虚拟机与沙箱检测
description: 识别样本中的虚拟机/沙箱环境检测手段（硬件特征、注册表/设备、指令行为、时间与资源特征），并给出分析环境的搭建与观测思路。触发词：反虚拟机、anti-VM、沙箱检测、VMware、VirtualBox、环境检测。
tags: [Windows, Linux, 反虚拟机, 沙箱, 环境检测]
source: 
  - https://evasions.checkpoint.com/src/Evasions/index.html
  - https://arxiv.org/abs/1811.01190
  - https://learn.microsoft.com/en-us/windows/win32/api/sysinfoapi/nf-sysinfoapi-getsysteminfo
verified: 部分需人工复核：具体厂商特征串与注册表路径随产品版本变化，表中条目只作线索
---

# 反虚拟机与沙箱检测

## 适用场景
- 样本在虚拟机/沙箱里不执行真实逻辑（空跑、延迟、假分支）。
- 搭建分析环境时需要知道「环境要伪装什么」。
- 前置：已确认样本行为差异来自环境检测而非反调试（见 `knowledge/anti-debug/anti-debug-countermeasures`）。

## 工具与命令
- 观测：对 `GetSystemInfo`、`GetComputerName`、`GetVolumeInformation`、`RegOpenKeyEx`/`RegQueryValueEx`、`CreateFile`（设备路径）、`cpuid`/`rdtsc` 下断点记录
- 进程/文件观测：Process Monitor（Sysinternals）过滤注册表与文件访问
- 硬件特征命令（Windows 自带）：`systeminfo`、`wmic computersystem get manufacturer,model`、`wmic bios get manufacturer`
- 沙箱/分析环境：REMnux（Linux）、FLARE VM（Windows）— 具体版本与组件需人工复核

## 操作步骤
1. 静态盘点候选点，按类别归类：
   - **CPU/指令类**：`cpuid`（hypervisor bit、vendor 串）、`rdtsc` 时间异常、`in` 指令（VMware 后门端口，**需人工复核**具体端口值）
   - **设备/文件类**：存在 `\\.\VBoxGuest`、`\\.\vmci`、`\\.\HGFS` 等设备路径；`C:\Windows\System32\drivers\vmmouse.sys` 等驱动文件
   - **注册表类**：VMware/VirtualBox/QEMU 相关键（路径随产品版本变化，**需人工复核**）
   - **MAC/网络类**：MAC OUI 前缀（VMware `00:0C:29`/`00:50:56`、VirtualBox `08:00:27`，**需人工复核**）、网卡名
   - **资源类**：CPU 核数、内存大小、磁盘大小、屏幕分辨率、鼠标移动/点击事件缺失
   - **进程/服务类**：vmtoolsd、VBoxService 等进程与服务
2. 动态验证：在候选点下断点，记录返回值，确认哪些点真正参与判定（用「改返回值后行为是否改变」来确认）。
3. 环境调整（按性价比排序）：① 增加内存/CPU 核数/磁盘；② 移除明显的 guest 工具与设备；③ 注入真实用户行为（鼠标移动、文件访问历史）；④ 对单个检测点定点处理。
4. 记录：环境规格、命中的检测点、处理方式、行为差异。

## 判断依据
- 环境检测确认判据：修改某个环境特征后样本行为改变（从空跑变为执行主逻辑）。
- 环境可用判据：样本在分析环境中能稳定走到主逻辑，且重复运行结果一致。
- 若调整多个特征都无变化，说明行为差异来自反调试或时间类检测，回到 anti-debug 条目。

## 常见坑
- 特征串随产品版本变化：硬编码的注册表路径/设备名/ MAC OUI 可能过时。
- 现代样本会组合多类检测（硬件 + 资源 + 行为），单一伪装通常不够。
- 行为类检测（鼠标移动、文件访问历史、运行时间）无法靠改配置绕过，需要模拟真实使用轨迹。
- 沙箱自动化环境（无人工交互）最容易触发行为类检测。
- 把所有环境特征都改掉会让环境变得不真实，可能触发其他异常；优先改被验证为判定点的特征。
- 结论要标注分析环境规格，换环境后结论可能不成立。

## 术语对照
- 反虚拟机 = anti-VM / VM detection
- 沙箱 = sandbox
- 管理程序 = hypervisor
- 环境检测 = environment fingerprinting
- 硬件指纹 = hardware fingerprint
- 行为检测 = behavioral detection
