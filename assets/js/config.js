/* ==========================================================================
 * 站点配置 / Site configuration
 *
 * 想修改主页上的姓名、简介、技能或联系方式，只需要编辑这个文件，
 * 提交后 GitHub Pages 会自动更新。
 * To change your name, bio, skills or contact details, edit this file only.
 * ========================================================================== */

window.SITE_CONFIG = {
  // GitHub 账号信息（头像、仓库列表、统计数字都从这里读取）
  // GitHub account that the avatar, repositories and statistics come from.
  github: {
    username: "BlackScorpio19921109",
    avatarUrl: "https://avatars.githubusercontent.com/u/19646257?v=4",
  },

  // 页面上显示的名称。留空则显示 GitHub 用户名。
  // Display name. Leave empty to use the GitHub username.
  displayName: "",

  // 联系方式：留空 "" 表示不在页面上显示对应入口。
  // Contact details: leave as "" to hide the matching link.
  links: {
    email: "",
  },

  // 技能分组，每组包含中英文标题和若干条目。
  // Skill groups: each has a bilingual title and a list of items.
  skills: [
    {
      title: { zh: "编程语言", en: "Languages" },
      items: ["C++", "Python", "C", "Shell", "HTML / CSS / JavaScript"],
    },
    {
      title: { zh: "框架与平台", en: "Frameworks & platforms" },
      items: ["vLLM", "vLLM-Ascend", "TensorFlow", "Caffe"],
    },
    {
      title: { zh: "工具与环境", en: "Tools & environment" },
      items: ["Git", "Linux", "CMake"],
    },
  ],

  // 中英文界面文案 / Chinese and English interface strings
  i18n: {
    zh: {
      "page.title": "BlackScorpio19921109 · 个人主页",
      "nav.skip": "跳到正文",
      "stats.label": "GitHub 统计",
      "nav.about": "关于",
      "nav.projects": "项目",
      "nav.skills": "技能",
      "nav.contact": "联系",
      "nav.lang_toggle": "Switch to English",
      "nav.theme_toggle": "切换深色 / 浅色主题",
      "hero.title": "软件开发工程师",
      "hero.summary":
        "你好，我是 BlackScorpio19921109。这里是我的个人主页，汇总了我的公开项目、技术栈和联系方式。",
      "hero.focus": "近期主要关注 vLLM、vLLM-Ascend 等大模型推理框架。",
      "hero.cta.github": "在 GitHub 上关注我",
      "hero.cta.email": "发邮件联系我",
      "stats.repos": "公开仓库",
      "stats.stars": "获得 Star",
      "stats.forks": "Fork 数",
      "stats.since": "加入 GitHub",
      "projects.title": "开源项目",
      "projects.subtitle": "来自 GitHub 的公开仓库，按最近更新时间排序。",
      "projects.filter_label": "按类型筛选项目",
      "projects.filter.all": "全部",
      "projects.filter.own": "原创",
      "projects.filter.fork": "Fork",
      "projects.fork_badge": "Fork",
      "projects.no_description": "暂无描述",
      "projects.updated": "{time}更新",
      "projects.just_now": "刚刚",
      "projects.empty": "这个分类下暂时没有项目。",
      "projects.unavailable": "项目列表暂时无法加载，请前往 GitHub 查看。",
      "projects.view_all": "在 GitHub 上查看全部项目 →",
      "skills.title": "技能",
      "skills.subtitle": "技术栈与日常使用的工具。",
      "contact.title": "联系我",
      "contact.text":
        "想交流技术、合作，或者只是打个招呼？欢迎通过下面的方式找到我。",
      "contact.github": "GitHub 主页",
      "footer.built": "由 GitHub Pages 驱动",
      "footer.back_top": "返回顶部",
      "notfound.title": "页面不存在",
      "notfound.text": "你访问的页面可能已被移动或删除。",
      "notfound.back": "返回首页 →",
    },
    en: {
      "page.title": "BlackScorpio19921109 · Personal homepage",
      "nav.skip": "Skip to content",
      "stats.label": "GitHub statistics",
      "nav.about": "About",
      "nav.projects": "Projects",
      "nav.skills": "Skills",
      "nav.contact": "Contact",
      "nav.lang_toggle": "切换为中文",
      "nav.theme_toggle": "Toggle dark / light theme",
      "hero.title": "Software Developer",
      "hero.summary":
        "Hi, I'm BlackScorpio19921109. This is my personal home page: my public projects, skills and how to reach me.",
      "hero.focus":
        "Lately I've been following LLM inference frameworks such as vLLM and vLLM-Ascend.",
      "hero.cta.github": "Follow me on GitHub",
      "hero.cta.email": "Email me",
      "stats.repos": "Public repositories",
      "stats.stars": "Stars earned",
      "stats.forks": "Forks",
      "stats.since": "On GitHub since",
      "projects.title": "Open source projects",
      "projects.subtitle":
        "Public repositories from GitHub, most recently updated first.",
      "projects.filter_label": "Filter projects by type",
      "projects.filter.all": "All",
      "projects.filter.own": "Own",
      "projects.filter.fork": "Forks",
      "projects.fork_badge": "Fork",
      "projects.no_description": "No description yet",
      "projects.updated": "Updated {time}",
      "projects.just_now": "just now",
      "projects.empty": "No projects in this category yet.",
      "projects.unavailable":
        "The project list could not be loaded right now. Please visit GitHub instead.",
      "projects.view_all": "View all projects on GitHub →",
      "skills.title": "Skills",
      "skills.subtitle": "Technologies and tools I work with.",
      "contact.title": "Get in touch",
      "contact.text":
        "Want to talk tech, collaborate, or just say hello? Reach me through any of the links below.",
      "contact.github": "GitHub profile",
      "footer.built": "Powered by GitHub Pages",
      "footer.back_top": "Back to top",
      "notfound.title": "Page not found",
      "notfound.text": "The page you are looking for may have been moved or deleted.",
      "notfound.back": "Back to homepage →",
    },
  },
};
