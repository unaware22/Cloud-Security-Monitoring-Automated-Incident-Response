'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  Box,
  Layers,
  Sparkles,
  Loader2,
  PackageSearch,
} from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
import { GAME_CATEGORIES } from '@/lib/categories';
import { ProductItem } from '@/lib/types';

function ProductsContent() {
  const searchParams = useSearchParams();

  const initialGame = searchParams.get('game') || 'all';
  const initialSub1 = searchParams.get('subCategory1') || 'all';
  const initialSub2 = searchParams.get('subCategory2') || 'all';
  const initialSearch = searchParams.get('search') || searchParams.get('q') || '';
  const initialSort = searchParams.get('sort') || 'popular';

  const [selectedGame, setSelectedGame] = useState<string>(initialGame);
  const [selectedSub1, setSelectedSub1] = useState<string>(initialSub1);
  const [selectedSub2, setSelectedSub2] = useState<string>(initialSub2);
  const [searchTerm, setSearchTerm] = useState<string>(initialSearch);
  const [sortBy, setSortBy] = useState<string>(initialSort);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch products based on filters
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (selectedGame !== 'all') query.set('game', selectedGame);
        if (selectedSub1 !== 'all') query.set('subCategory1', selectedSub1);
        if (selectedSub2 !== 'all') query.set('subCategory2', selectedSub2);
        if (searchTerm.trim()) query.set('search', searchTerm.trim());
        if (sortBy) query.set('sort', sortBy);

        const res = await fetch(`/api/products?${query.toString()}`);
        const json = await res.json();
        if (json.success) {
          setProducts(json.data);
        } else {
          setProducts([]);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(() => {
      fetchProducts();
    }, 250);

    return () => clearTimeout(timer);
  }, [selectedGame, selectedSub1, selectedSub2, searchTerm, sortBy]);

  const activeGameConfig = GAME_CATEGORIES.find((g) => g.id === selectedGame);

  const gameTabs = [
    { id: 'all', label: 'SEMUA GAME', Icon: Sparkles, active: 'bg-[#367723] border-[#1f4813]' },
    { id: 'minecraft', label: 'MINECRAFT', Icon: Box, active: 'bg-[#367723] border-[#1f4813]' },
    { id: 'roblox', label: 'ROBLOX', Icon: Layers, active: 'bg-[#0095f6] border-[#006bb3]' },
  ];

  return (
    <div className="w-full min-h-screen bg-[#111111] text-white pt-[68px] sm:pt-[78px] md:pt-[86px] lg:pt-[92px]">
      {/* ── Header Block (blocky Minecraft panel with pixel notches) ── */}
      <section className="w-full bg-[#181818] border-b border-neutral-800">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-9">
          {/* Stepped pixel notches */}
          <div className="flex items-end gap-1.5 mb-4">
            <div className="w-5 h-2.5 bg-[#367723]" />
            <div className="w-5 h-4 bg-[#367723]" />
            <div className="w-5 h-2.5 bg-[#367723]" />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#367723] text-white text-[11px] font-black uppercase tracking-wider border-b-2 border-[#1f4813] mb-4">
            <PackageSearch className="w-3.5 h-3.5" />
            <span>Katalog Resmi Game Item</span>
          </div>
          <h1 className="minecraft-font-folder text-3xl sm:text-4xl lg:text-5xl text-white tracking-wide leading-none">
            Katalog Produk
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 mt-3 max-w-2xl font-config-text">
            Cari dan filter akun, item, skin, serta paket game Minecraft &amp; Roblox resmi dalam satu halaman.
          </p>
        </div>
      </section>

      {/* ── Filters + Grid ── */}
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-7">
        {/* 1. Game Selector Tabs */}
        <div className="flex flex-wrap items-center gap-2.5">
          {gameTabs.map(({ id, label, Icon, active }) => {
            const isActive = selectedGame === id;
            return (
              <button
                key={id}
                onClick={() => {
                  setSelectedGame(id);
                  setSelectedSub1('all');
                  setSelectedSub2('all');
                }}
                className={`flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-none text-xs sm:text-sm font-black uppercase tracking-wider transition-all duration-150 border ${
                  isActive
                    ? `${active} text-white border-b-4 shadow-lg`
                    : 'bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 border-neutral-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* 2. Subcategory Level 1 (Dynamic based on selected game) */}
        {activeGameConfig && (
          <div className="flex flex-wrap items-center gap-2 border-l-4 border-[#367723] pl-3">
            <span className="text-neutral-500 font-mono text-[11px] uppercase mr-1 tracking-wider">Kategori</span>
            {activeGameConfig.subcategories.map((sub) => {
              const isSelected = selectedSub1 === sub.id;
              const accent = selectedGame === 'roblox' ? 'bg-[#0095f6] border-[#006bb3]' : 'bg-[#367723] border-[#1f4813]';
              return (
                <button
                  key={sub.id}
                  onClick={() => {
                    setSelectedSub1(sub.id);
                    setSelectedSub2('all');
                  }}
                  className={`px-3.5 py-1.5 rounded-none text-xs font-bold uppercase tracking-wide transition-all border ${
                    isSelected
                      ? `${accent} text-white border-b-2`
                      : 'bg-neutral-900 text-neutral-400 hover:text-white hover:bg-neutral-800 border-neutral-800'
                  }`}
                >
                  {sub.name}
                </button>
              );
            })}
          </div>
        )}

        {/* 3. Subcategory Level 2 (For Roblox Sub-Games) */}
        {selectedGame === 'roblox' &&
          selectedSub1 !== 'all' &&
          activeGameConfig?.subcategories
            .find((s) => s.id === selectedSub1)
            ?.childSubcategories && (
            <div className="flex flex-wrap items-center gap-2 border-l-4 border-[#0095f6] pl-3">
              <span className="text-neutral-500 font-mono text-[11px] uppercase mr-1 tracking-wider">Tipe</span>
              {activeGameConfig.subcategories
                .find((s) => s.id === selectedSub1)
                ?.childSubcategories?.map((child) => (
                  <button
                    key={child.id}
                    onClick={() => setSelectedSub2(child.id)}
                    className={`px-3 py-1 rounded-none text-xs font-bold uppercase tracking-wide transition-all border ${
                      selectedSub2 === child.id
                        ? 'bg-[#0095f6] text-white border-[#006bb3] border-b-2'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white hover:bg-neutral-800 border-neutral-800'
                    }`}
                  >
                    {child.name}
                  </button>
                ))}
            </div>
          )}

        {/* 4. Search and Sort Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          {/* Search Input */}
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama item atau keyword..."
              className="w-full pl-10 pr-4 py-2.5 rounded-none bg-neutral-900 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#367723] transition-colors"
            />
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500" />
            <span className="text-xs text-neutral-400 font-bold uppercase tracking-wider">Urutkan</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 rounded-none bg-neutral-900 border border-neutral-800 text-xs font-bold text-white uppercase tracking-wider focus:outline-none focus:border-[#367723] cursor-pointer"
            >
              <option value="popular">Terpopuler</option>
              <option value="price_asc">Harga Termurah</option>
              <option value="price_desc">Harga Termahal</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#367723] animate-spin" />
            <p className="text-xs text-neutral-400 font-bold uppercase tracking-wider">Memuat produk...</p>
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="py-20 bg-neutral-900/60 border border-neutral-800 rounded-none text-center space-y-3">
            <PackageSearch className="w-10 h-10 text-neutral-600 mx-auto" />
            <p className="text-sm font-black text-neutral-200 uppercase tracking-wider">Tidak ada produk yang cocok</p>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto font-config-text">
              Coba ubah kata kunci pencarian atau ganti kategori filter di atas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-32 flex flex-col items-center justify-center gap-3 min-h-screen bg-[#111111]">
          <Loader2 className="w-8 h-8 text-[#367723] animate-spin" />
          <p className="text-xs text-neutral-400 font-bold uppercase tracking-wider">Memuat katalog produk...</p>
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
