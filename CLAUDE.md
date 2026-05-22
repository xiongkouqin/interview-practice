# CLAUDE.md

## 项目定位

- 自用的面试八股文练习网站（本人目标岗位：Java开发）

## 项目核心功能描述
- 支持通过上传例如 mhtml (如@docs/example.mhtml)文件来将更多面试题/标准答案入库 
- 打开网站能选择不同的主题进行练习，每个主题下有若干个题目，题目应该维护必要的状态，如是否回答过，上一次回答的答案，评分，不是满分的原因和查看答案等 
- 通过该网站可以通过语音对话来回答面试问题

## 项目开发要求 

1. 前端请使用 `anthropics/frontend-design`, `react-best-practices`，`nextlevelbuilder/ui-ux-pro-max-skill` 这些skill 
2. 网页风格：vibrant, engaging colors, using cards if necessary 
3. 如果需要安装依赖，请在本项目内创建环境，不要污染全局环境 
4. AI功能，使用Anthropic的SDK，如果需要Base Url和.env 请叫用户写入合适的文件
5. 请用git管理项目 
6. 必要的输出，请不要放在全局claude目录，而是存放在项目的目录下，比如生成的计划、核心文档等 

