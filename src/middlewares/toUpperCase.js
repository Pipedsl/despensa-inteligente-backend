export const toUpperCase = (req, res, next) => {
  if (req.body) {
    if (typeof req.body.nombre === 'string') {
      req.body.nombre = req.body.nombre.trim().toUpperCase();
    }
    if (typeof req.body.marca === 'string') {
      req.body.marca = req.body.marca.trim().toUpperCase();
    }
    if (typeof req.body.categoria === 'string') {
      req.body.categoria = req.body.categoria.trim().toUpperCase();
    }
  }
  next();
};
