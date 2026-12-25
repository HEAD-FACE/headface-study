// Tailwind (v3.4.17, the same version cdn.tailwindcss.com served) for the 6 pages that use its classes.
// css/tw.css is GENERATED from this file — do not edit it by hand. Regenerate after adding a Tailwind class to
// index/subject/progress/course/videos/settings.html or to a class string in js/:
//   npx -y tailwindcss@3.4.17 -c scripts/tailwind.config.cjs -i scripts/tailwind.input.css -o css/tw.css --minify
// (replaces the in-browser Play CDN, which Tailwind says is not for production: it compiled the CSS on every page load)
module.exports = {
  content: {
    relative: true,
    files: ['../index.html', '../subject.html', '../progress.html', '../course.html', '../videos.html', '../settings.html', '../js/**/*.js'],
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['Prompt', 'sans-serif'],
      },
      colors: {
        brand: { DEFAULT: '#10b981', 50: '#ecfdf5', 100: '#d1fae5', 500: '#10b981', 600: '#059669' },
        mint: { 50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7', 400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857' },
        sky: { 50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8', 500: '#0ea5e9', 600: '#0284c7' },
      },
    },
  },
};
