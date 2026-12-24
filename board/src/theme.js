export const THEMES = {
  light: { bg: '#ffffff', ink: '#16181d', blue: '#1558c0', red: '#c62828', green: '#0b7a3e', curve: '#1558c0', curves: ['#1558c0', '#c62828', '#0b7a3e', '#b45309', '#7a2fb5'], fills: ['#7a2fb5', '#0b7a3e', '#d06a00', '#0a8f9c', '#c2337f', '#7d6608'], fold: '#e8674f', asym: '#c62828', point: '#7a2fb5', hole: '#b45309', axis: '#3b4149', grid: '#dde2e8', solid: [70, 130, 205], plane: [240, 170, 40], line: '#22272e', section: '#c62828', glow: '#3d8bff' },
  dark: { bg: '#14181d', ink: '#f3f3ee', blue: '#6cc4ee', red: '#ff8577', green: '#66d9a0', curve: '#6cc4ee', curves: ['#6cc4ee', '#ff8577', '#66d9a0', '#ffc069', '#d0a8ff'], fills: ['#c79bff', '#5fd693', '#ffb259', '#4fd6e0', '#ff8cc6', '#e0cf5a'], fold: '#ff8f78', asym: '#ff8577', point: '#d0a8ff', hole: '#ffc069', axis: '#b4bcc6', grid: '#2b323a', solid: [88, 160, 225], plane: [255, 200, 80], line: '#e8eaed', section: '#ff8577', glow: '#6cc4ee' },
};
export const INKS = ['ink', 'blue', 'red', 'green'];
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
