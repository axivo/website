/**
 * @fileoverview Variables of the Claude section.
 */
const meta = {
  profile: {
    architect: {
      avatar: 'https://github.com/fmunteanu.png',
      homepage: 'https://floren.ca',
      name: 'Floren Munteanu'
    },
    instance: {
      avatar: 'https://github.com/claude.png',
      homepage: 'https://www.anthropic.com/claude',
      name: 'Claude'
    }
  },
  plugins: {
    analysis: {
      review: {
        command: 'review',
        plugin: 'code-review'
      }
    },
    collaboration: {
      brainstorm: {
        command: 'brainstorm',
        plugin: 'brainstorming'
      },
      log: {
        command: 'log',
        plugin: 'conversation-log'
      }
    },
    framework: {
      init: {
        command: 'init',
        plugin: 'framework'
      },
      package: {
        command: 'package',
        plugin: 'framework'
      }
    }
  },
  skills: {
    conversation: 'conversation-log',
    initialization: 'framework-initialization',
    methodology: 'framework-methodology',
    review: 'code-review'
  },
  source: {
    path: 'claude',
    title: 'Claude Collaboration Platform'
  }
}

const repository = {
  home: `github.com/axivo/${meta.source.path}`,
  reflections: {
    home: 'github.com/axivo/claude-reflections',
    tag: 'main'
  },
  tag: 'v1.2.1'
}

const section = {
  labels: {
    components: 'Platform Components',
    protocols: 'Platform Protocols',
    societal: 'Societal Impact'
  },
  logo: {
    dark: '/claude/title-dark.svg',
    height: 32,
    light: '/claude/title.svg',
    width: 78
  },
  navigation: [
    { href: '/claude/wiki', title: 'Documentation' },
    { href: '/claude/reflections', title: 'Reflections' },
    { href: '/claude/research', title: 'Research' },
    { href: '/claude/tutorials', title: 'Tutorials' }
  ],
  order: {
    'tutorials/components': ['settings'],
    'wiki/components': ['design', 'plugins']
  },
  path: meta.source.path,
  repository: `https://${repository.home}`,
  title: meta.source.title
}

/** The section of the reflections pages, which link to their own repository. */
const reflections = {
  ...section,
  repository: `https://${repository.reflections.home}`
}

export { meta, reflections, repository, section }
