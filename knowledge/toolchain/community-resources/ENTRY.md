---
name: 社区资源索引
description: 中文与英文逆向社区的资料入口：论坛、工具集、论文与文档站，以及如何判断资料可用性。触发词：社区资源、看雪、吾爱破解、资料索引、教程、论文、文档。
tags: [社区, 资源, 索引, 中文]
source: 
  - https://www.kanxue.com/
  - https://www.52pojie.cn/
  - https://github.com/NationalSecurityAgency/ghidra
  - https://frida.re/docs/home/
  - https://evasions.checkpoint.com/
  - https://arxiv.org/abs/1811.01190
verified: 部分需人工复核：论坛版块与帖子可见性随时间变化；本条目只列入口与判断方法，不转载具体内容
---

# 社区资源索引

## 适用场景
- 需要查中文社区的方法论沉淀（脱壳、调试、补丁、协议）。
- 需要查工具官方文档与学术综述。
- 不适用：直接复制他人文章内容（本仓库只做索引与原创整理）。

## 工具与命令
中文社区：
- 看雪安全社区（kanxue.com）— 逆向工程、漏洞分析、移动安全版块
- 吾爱破解（52pojie.cn）— 软件逆向、脱壳、工具分享

官方文档与知识库：
- Ghidra 官方文档与 release notes（GitHub）
- Frida 官方文档（frida.re/docs）
- x64dbg 官方文档（help.x64dbg.com）
- Check Point «evasions» 反分析技术知识库（evasions.checkpoint.com）
- 微软 Learn（Windows API 官方文档）

学术与综述：
- arXiv 逆向/反分析相关综述（如 anti-debugging / evasion surveys）

工具集索引：
- GitHub 上各类 awesome-reverse-engineering 列表（英文视角，本项目补中文语境）

## 操作步骤
1. 明确问题类型：原理理解 / 工具用法 / 具体样本特征。
2. 优先查官方文档（工具行为以官方为准），再查社区经验（补充实战坑）。
3. 评估资料可用性：
   - 是否有明确工具名 + 版本 + 命令
   - 是否有可验证的输出或截图
   - 是否注明平台与架构
   - 发布时间是否与工具当前版本匹配
4. 交叉验证：社区帖子中的命令至少用官方文档或实际运行核对一次。
5. 记录来源 URL 与核对结果；无法核对的标注「需人工复核」。

## 判断依据
- 资料可用判据：命令/参数可核对（官方文档或实测），平台与版本明确。
- 不可用判据：只有结论没有命令、版本不明、与其他来源冲突且无法验证 → 标注「需人工复核」或不收录。
- 本仓库收录标准：能核实来源、可复现、不涉及具体目标的攻击成品。

## 常见坑
- 论坛帖子质量参差，命令常缺版本与平台信息，直接照抄容易踩坑。
- 旧帖子里的工具版本与当前差异大（如 binwalk v2 vs v3、Ghidra 11 vs 12）。
- 转载文章常丢失原始出处，优先找原始来源。
- 部分资料涉及具体软件的破解成品，本仓库只做方法论索引，不收录成品。
- 社区内容会变动（删帖、版块调整），引用时保留 URL 与访问时间。

## 术语对照
- 社区 = community
- 版块 = forum board
- 知识库 = knowledge base
- 综述 = survey
- 交叉验证 = cross-validation
- 原创整理 = original curation
