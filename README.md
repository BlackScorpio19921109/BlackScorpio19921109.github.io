# BlackScorpio19921109 个人主页

线上地址：<https://blackscorpio19921109.github.io/>

一个无需构建、无第三方依赖的静态个人主页，由 GitHub Pages 直接托管。纯 HTML / CSS / JavaScript，支持中英文切换、深色 / 浅色主题，项目列表来自 GitHub 公开数据。

## 目录结构

```
.
├── index.html               # 主页
├── 404.html                # 找不到页面时的提示页
├── favicon.svg              # 网站图标
├── .nojekyll                # 让 GitHub Pages 原样发布文件，不做 Jekyll 构建
├── assets/
│   ├── css/
│   │   └── style.css        # 主页样式（颜色、排版、响应式布局）
│   └── js/
│       ├── config.js        # ★ 个人资料与中英文文案，改内容只需要动这个文件
│       └── main.js          # 主页逻辑（语言 / 主题切换、项目列表渲染）
├── data/
│   └── snapshot.json        # 仓库列表的离线快照（接口不可用时的兜底数据）
└── scripts/
    └── update_snapshot.py   # 重新生成上面的快照
```

## 修改个人资料

编辑 `assets/js/config.js`：

| 字段 | 说明 |
| --- | --- |
| `displayName` | 页面上显示的名称，留空则使用 GitHub 用户名 |
| `links.email` | 联系邮箱，留空则不显示邮箱按钮 |
| `github.excludeRepos` | 不在"开源项目"中展示的仓库名 |
| `i18n.zh` / `i18n.en` | 页面上所有中英文文案（简介、联系方式等） |

提交到 `master` 分支后，GitHub Pages 会在一两分钟内自动发布。

## 私密文档

`docs/` 里的文档是加密后发布的，访问 `docs/reader.html` 并输入密码才能阅读。明文放在 `private-docs/`，这个目录已被 git 忽略，不要提交或发布它。

修改或新增文档后重新加密：

```bash
node scripts/encrypt_docs.js          # 会提示输入密码
DOCS_PASSWORD='...' node scripts/encrypt_docs.js
```

脚本会把 `private-docs/*.html` 加密成 `docs/*.enc`，密码不会写入任何文件。更换密码也用同样的方法：用新密码重新运行一次。

## 本地预览

在仓库目录启动任意静态文件服务器，例如：

```bash
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

直接双击 `index.html` 也可以打开，但项目列表依赖 `data/snapshot.json` 的读取，建议用上面的方式。

## 更新项目快照

页面会先展示 `data/snapshot.json` 里的数据，然后在浏览器中实时请求 GitHub 公共接口刷新，所以日常不需要手动维护。如果希望兜底数据保持最新，运行：

```bash
python3 scripts/update_snapshot.py
```

接口提示超出速率限制时，可设置环境变量 `GITHUB_TOKEN` 为任意能读取公开仓库的令牌后再运行。令牌只从环境变量读取，不会写入任何文件。

如果 GitHub 账号更换了头像或用户名，请同步修改 `assets/js/config.js` 中的 `github` 字段和 `index.html` 里的头像地址。
