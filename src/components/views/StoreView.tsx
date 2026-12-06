import { useMemo, useState } from 'react';
import {
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { CartItem, StoreProduct } from '../../types/sihli';
import { PRODUCT_MUG_IMAGE } from '../../data/sihliData';
import { SafeImage } from '../ui/BrandMark';

interface StoreViewProps {
  products: StoreProduct[];
  cart: CartItem[];
  onAddToCart: (product: StoreProduct, size?: string) => void;
  onUpdateCartQty: (productId: string, delta: number, size?: string) => void;
  onOpenCart: () => void;
}

const DEFAULT_CATEGORIES = ['Kupa Bardak', 'Tişört', 'Atkı', 'Anahtarlık'];

export function StoreView({
  products,
  cart,
  onAddToCart,
  onUpdateCartQty,
  onOpenCart,
}: StoreViewProps) {
  const [category, setCategory] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});

  const categoryTabs = useMemo(() => {
    const extras = Array.from(
      new Set(products.map((p) => p.category).filter((c) => !DEFAULT_CATEGORIES.includes(c)))
    );
    return [
      { id: 'all', label: 'Tümü' },
      ...DEFAULT_CATEGORIES.map((c) => ({ id: c, label: c })),
      ...extras.map((c) => ({ id: c, label: c })),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (category === 'all') return products;
    return products.filter((p) => p.category === category);
  }, [products, category]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );

  const getActiveSize = (product: StoreProduct): string | undefined => {
    if (!product.sizes || product.sizes.length === 0) return undefined;
    const saved = selectedSizes[product.id];
    if (saved && product.sizes.includes(saved)) return saved;
    if (product.sizes.includes('M')) return 'M';
    return product.sizes[0];
  };

  const handleSelectSize = (productId: string, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
  };

  return (
    <div className="space-y-5">
      {/* Store Editorial Header */}
      <section className="bg-white dark:bg-[#191B20] rounded-2xl sm:rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F]">
              Şıhlı Resmi Store
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#202124] dark:text-[#F3F4F6] leading-tight">
              Şıhlı Koleksiyonu & Hediyelik Ürünler
            </h2>
            <p className="text-xs sm:text-sm text-[#85858B] dark:text-[#A1A5B0] leading-relaxed">
              Her alışveriş doğrudan Şıhlı Yardımlaşma ve Dayanışma Derneği öğrenci burs ve köy projelerine katkı sağlar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCart}
              className="h-8 sm:h-9 inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#202124] dark:bg-[#981F35] hover:bg-black dark:hover:bg-[#681525] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C4A46B]" />
              <span className="tabular-nums">
                Sepetim ({totalItems} · {totalAmount} TL)
              </span>
            </button>

            <span className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] tabular-nums">
              {products.length} ürün
            </span>
          </div>
        </div>

        <div className="md:col-span-5 aspect-[16/7] md:aspect-auto md:max-h-[190px] bg-[#F0EFEA] dark:bg-[#23262E]">
          <SafeImage
            src={PRODUCT_MUG_IMAGE}
            alt="Şıhlı Store öne çıkan koleksiyon"
            className="w-full h-full object-cover"
            fallbackTitle="Şıhlı Store"
          />
        </div>
      </section>

      {/* Live Inline Cart Summary Bar */}
      <section
        aria-label="Canlı sepet özeti"
        className={`rounded-2xl border p-3 sm:p-3.5 transition-colors ${
          totalItems > 0
            ? 'bg-[#981F35]/6 dark:bg-[#981F35]/15 border-[#981F35]/30 dark:border-[#981F35]/40'
            : 'bg-white dark:bg-[#191B20] border-[#ECECEF] dark:border-[#2A2D36]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#981F35] text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-display text-xs sm:text-sm font-bold text-[#202124] dark:text-[#F3F4F6] tabular-nums">
                  {totalItems > 0
                    ? `Sepetinizde ${totalItems} adet ürün var`
                    : 'Sepetiniz henüz boş'}
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                  Toplam: {totalAmount} TL
                </span>
              </div>
              {cart.length > 0 ? (
                <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] mt-0.5 truncate">
                  {cart
                    .map(
                      (i) =>
                        `${i.quantity}× ${i.product.name}${
                          i.selectedSize ? ` (${i.selectedSize})` : ''
                        } (${i.product.price * i.quantity} TL)`
                    )
                    .join(' · ')}
                </p>
              ) : (
                <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                  Ürün ve beden seçip ekledikçe toplam tutar burada anlık güncellenir.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
              totalItems > 0
                ? 'bg-[#981F35] hover:bg-[#681525] text-white'
                : 'bg-[#F7F7F5] dark:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6]'
            }`}
          >
            <span>{totalItems > 0 ? 'Ödeme & Teslimat' : 'Sepeti Gör'}</span>
          </button>
        </div>
      </section>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {categoryTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === tab.id
                ? 'bg-[#981F35] text-white'
                : 'bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 2-Column Mobile / 4-Column Desktop Product Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {filteredProducts.map((product) => {
          const activeSize = getActiveSize(product);
          const inCartForSize = cart.find(
            (i) => i.product.id === product.id && (i.selectedSize ?? '') === (activeSize ?? '')
          );
          const qtyForSize = inCartForSize?.quantity ?? 0;
          const totalQtyInCart = cart
            .filter((i) => i.product.id === product.id)
            .reduce((sum, i) => sum + i.quantity, 0);

          return (
            <div
              key={product.id}
              className="bg-white dark:bg-[#191B20] rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className={`relative block w-full aspect-4/3 overflow-hidden text-left cursor-pointer ${product.accentTone} dark:bg-[#23262E]`}
                >
                  {product.image ? (
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover ${
                        !product.inStock ? 'opacity-50 grayscale' : ''
                      }`}
                      fallbackTitle={product.name}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                      <Sparkles className="w-6 h-6 text-[#981F35] dark:text-[#E56B7F] mb-1.5" />
                      <span className="font-display text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                        {product.category}
                      </span>
                    </div>
                  )}

                  {!product.inStock && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-[#202124] text-white text-[10px] font-bold">
                      Tükendi
                    </span>
                  )}

                  {totalQtyInCart > 0 && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-[#981F35] text-white font-mono text-[11px] font-bold shadow-xs tabular-nums">
                      {totalQtyInCart} sepette
                    </span>
                  )}
                </button>

                <div className="p-3 sm:p-4 space-y-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0] truncate">
                      {product.category}
                    </p>
                    <h3 className="font-display text-xs sm:text-sm font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5 line-clamp-1">
                      {product.name}
                    </h3>
                    <p className="text-[11px] text-[#85858B] dark:text-[#A1A5B0] mt-1 line-clamp-2 hidden sm:block">
                      {product.description}
                    </p>
                  </div>

                  {/* Size Selector Chips when sizes are available */}
                  {product.sizes && product.sizes.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-[#85858B] dark:text-[#A1A5B0] block">
                        Beden: <strong className="text-[#202124] dark:text-[#F3F4F6]">{activeSize}</strong>
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {product.sizes.map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => handleSelectSize(product.id, size)}
                            className={`min-w-[26px] h-[24px] px-1.5 rounded-md font-mono text-[10px] font-bold border transition-colors cursor-pointer ${
                              activeSize === size
                                ? 'bg-[#981F35] border-[#981F35] text-white'
                                : 'bg-[#F7F7F5] dark:bg-[#23262E] border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#D1D5DB] hover:border-[#981F35]/40'
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-xs sm:text-sm font-bold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                      {product.price} TL
                    </p>
                    {qtyForSize > 0 && (
                      <p className="font-mono text-[11px] font-semibold text-[#25865B] dark:text-[#4ADE80] tabular-nums">
                        {qtyForSize * product.price} TL
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-3 pb-3 sm:px-4 sm:pb-4 space-y-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                    className="min-h-[38px] px-2.5 rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] text-[11px] sm:text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
                  >
                    Detay
                  </button>

                  {!product.inStock ? (
                    <button
                      type="button"
                      disabled
                      className="flex-1 min-h-[38px] rounded-xl bg-[#ECECEF] dark:bg-[#23262E] text-[#85858B] text-[11px] sm:text-xs font-semibold cursor-not-allowed"
                    >
                      Stokta Yok
                    </button>
                  ) : qtyForSize > 0 ? (
                    <div className="flex-1 min-h-[38px] rounded-xl bg-[#F7F7F5] dark:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] flex items-center justify-between px-1">
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(product.id, -1, activeSize)}
                        aria-label="Sepetten azalt"
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#202124] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#191B20] cursor-pointer"
                      >
                        {qtyForSize === 1 ? (
                          <Trash2 className="w-3.5 h-3.5 text-[#C9364B]" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <span className="font-mono text-xs font-bold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                        {qtyForSize}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(product.id, 1, activeSize)}
                        aria-label="Sepete artır"
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#202124] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#191B20] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddToCart(product, activeSize)}
                      className="flex-1 min-h-[38px] rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {activeSize ? `Sepete Ekle (${activeSize})` : 'Sepete Ekle'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProduct(null);
          }}
        >
          <div className="w-full sm:max-w-md max-h-[88vh] bg-white dark:bg-[#191B20] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-xl border border-transparent dark:border-[#2A2D36] flex flex-col">
            <div className={`aspect-4/3 w-full shrink-0 ${selectedProduct.accentTone} dark:bg-[#23262E]`}>
              {selectedProduct.image ? (
                <SafeImage
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                  fallbackTitle={selectedProduct.name}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6">
                  <Sparkles className="w-9 h-9 text-[#981F35] dark:text-[#E56B7F] mb-2" />
                  <span className="font-display text-base font-semibold text-[#202124] dark:text-[#F3F4F6]">
                    {selectedProduct.category}
                  </span>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#85858B] dark:text-[#A1A5B0]">
                  {selectedProduct.category}
                </p>
                {!selectedProduct.inStock && (
                  <span className="text-xs font-bold text-[#C9364B]">Tükendi</span>
                )}
              </div>
              <h4 className="font-display text-lg font-bold text-[#202124] dark:text-[#F3F4F6]">
                {selectedProduct.name}
              </h4>
              <p className="text-sm text-[#202124]/80 dark:text-[#D1D5DB] leading-relaxed">
                {selectedProduct.description}
              </p>

              {selectedProduct.sizes && selectedProduct.sizes.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                    Beden Seçin: {getActiveSize(selectedProduct)}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProduct.sizes.map((size) => {
                      const active = getActiveSize(selectedProduct) === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleSelectSize(selectedProduct.id, size)}
                          className={`min-w-[38px] min-h-[34px] px-2.5 rounded-xl font-mono text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#981F35] border-[#981F35] text-white'
                              : 'bg-[#F7F7F5] dark:bg-[#23262E] border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#D1D5DB]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="font-mono text-lg font-bold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                {selectedProduct.price} TL
              </p>
            </div>

            {/* Bottom Action Bar */}
            <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#14161A] flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
              >
                Kapat
              </button>
              <button
                type="button"
                disabled={!selectedProduct.inStock}
                onClick={() => {
                  onAddToCart(selectedProduct, getActiveSize(selectedProduct));
                  setSelectedProduct(null);
                }}
                className={`flex-1 min-h-[42px] rounded-xl text-sm font-semibold ${
                  selectedProduct.inStock
                    ? 'bg-[#981F35] hover:bg-[#681525] text-white cursor-pointer'
                    : 'bg-[#ECECEF] dark:bg-[#23262E] text-[#85858B] cursor-not-allowed'
                }`}
              >
                {selectedProduct.inStock
                  ? getActiveSize(selectedProduct)
                    ? `Sepete Ekle (${getActiveSize(selectedProduct)})`
                    : 'Sepete Ekle'
                  : 'Stokta Yok'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
