function toPublicProduct(product) {
  return {
    id: product.id,
    title: product.title,
    description: product.description,
    price: Number(product.price),
    rating: Number(product.rating),
    images: product.images,
    category: product.category,
    pet_type: product.pet_type,
    stock_quantity: product.stock_quantity,
    created_at: product.created_at,
  };
}

module.exports = { toPublicProduct };
