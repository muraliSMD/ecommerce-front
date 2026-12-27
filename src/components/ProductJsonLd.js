"use client";

import JsonLd from "./JsonLd";

export default function ProductJsonLd({ product, url, brandName = "GRABSZY", currency = "INR" }) {
  const data = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.name,
    "image": product.images || [],
    "description": (product.description || "").replace(/<[^>]*>?/gm, ''), // Strip HTML
    "sku": product._id,
    "brand": {
      "@type": "Brand",
      "name": brandName
    },
    "offers": {
      "@type": "Offer",
      "url": url,
      "priceCurrency": currency,
      "price": product.price,
      "itemCondition": "https://schema.org/NewCondition",
      "availability": (product.stock > 0 || product.countInStock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    }
  };

  // Add reviews if available
  if (product.reviews?.length > 0) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      "ratingValue": product.rating,
      "reviewCount": product.numReviews
    };
    data.review = product.reviews.slice(0, 5).map(review => ({
      "@type": "Review",
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": review.rating
      },
      "author": {
        "@type": "Person",
        "name": review.name
      },
      "reviewBody": review.comment
    }));
  }

  return <JsonLd data={data} />;
}
