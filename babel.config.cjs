module.exports = {
  presets: [
    ["@babel/preset-env", { targets: { node: "current" } }],
    ["@babel/preset-react", { runtime: "automatic" }],
    // Adapta import.meta.env al entorno de Jest sin cambiar el código de Vite.
    ["babel-preset-vite", { env: true, glob: false }],
  ],
};
