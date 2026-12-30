// Which app this build is: 'vyora' (everything) or 'gym' (RepRise, gym only).
// The RepRise build (scripts/make_gym_build.py) rewrites this file. Add ?mode=gym to preview RepRise in a browser.
window.APP_MODE = window.APP_MODE || new URLSearchParams(location.search).get('mode') || 'vyora';
window.APP_NAME = window.APP_MODE === 'gym' ? 'RepRise' : 'Vyora';
