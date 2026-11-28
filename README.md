# Enterprise Solutions Hub (ESH)

Enterprise Solutions Hub is a static web platform for exploring business and technology challenges through research, proposed solutions, and interactive simulations. Its Brazilian Portuguese interface organizes 41 problem-oriented entries across 13 technology and engineering domains.

## Features

- Search by keyword and filter by domain or technology topic.
- Open a problem, review its evidence, and try the corresponding demonstration in the browser.
- Share a link to a specific problem or solution view.
- Explore the same catalog on desktop and mobile using keyboard or touch navigation.

## Technology stack

The site uses HTML, CSS, and browser JavaScript. Node.js generates the static distribution from JavaScript templates and public JSON data. Development tools include npm, ESLint, Prettier, and EditorConfig.

## Architecture

```text
src/
  data/                Data projection logic
  foundation/
    data/              Public domain definitions
    sheets/            Problem entries and demonstration markup
    templates/         Page layouts, components, and catalog explorer
    js/features/       Search, navigation, and reader interactions
    js/simulations/    Interactive scenario controllers
    css/               Ordered stylesheet sources
    media/             Site artwork
scripts/               Build, preview server, and test runner
tests/                 Data, simulation, distribution, and browser checks
dist/                  Generated public site
```

## Getting started

From the repository root, with Node.js 26 and npm installed, run:

```sh
npm ci
npm run build
npm run preview
```

Open [the local preview](http://127.0.0.1:4173). After editing the sources, rebuild and restart the preview server. Only the generated `dist/` directory is intended for hosting.

## Quality assurance

```sh
npm test
npm run lint
npm run format:check
```

The test command rebuilds the site and checks search behavior, simulation state transitions, and the public distribution. Distribution tests verify the file allowlist, domain fields, and correspondence between catalog entries and reader views. A separate WebKit suite exercises shared links, browser history, responsive layouts, and interactive controls. It requires an external Playwright Core installation with its matching WebKit browser.

## Author

Thiago Schmitz
