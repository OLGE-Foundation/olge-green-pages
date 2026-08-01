"use client";

import { useState, useRef, useEffect } from 'react';

interface SearchableDropdownProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  emptyLabel?: string;
}

export default function SearchableDropdown({
  options = [],
  value,
  onChange,
  placeholder,
  emptyLabel
}: SearchableDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Закрытие списка при клике вне компонента
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Автоматический сброс поиска при закрытии списка
  useEffect(() => {
    if (!isOpen) {
      setSearch('');
    }
  }, [isOpen]);

  const safeOptions = Array.isArray(options) ? options : [];
  const query = search.trim().toLowerCase();

  const filteredOptions = safeOptions.filter(option =>
    option.toLowerCase().includes(query)
  );

  const handleSelect = (option: string) => {
    onChange(option);
    setIsOpen(false);
    setSearch('');
  };

  const handleClear = () => {
    onChange('');
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      
      {/* Кнопка селекта */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-left focus:outline-none focus:ring-1 focus:ring-[#4ecb71] text-gray-700 flex justify-between items-center shadow-sm cursor-pointer"
      >
        <span className="truncate">{value || placeholder}</span>
        <svg className="w-4 h-4 text-gray-400 shrink-0 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Выпадающий список с гарантированным белым фоном и максимальным z-index */}
      {isOpen && (
        <div className="absolute top-full left-0 z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
          
          {/* Поле поиска */}
          <div className="p-2 sticky top-0 bg-white border-b border-gray-100 z-10">
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-gray-50 border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#4ecb71] text-gray-800"
              autoFocus
            />
          </div>

          <div className="py-1 bg-white">
            {/* Дефолтный вариант (например, All Cities) */}
            <button
              type="button"
              onClick={handleClear}
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              {emptyLabel || placeholder}
            </button>

            {/* Отрисовка элементов с уникальным ключом во избежание багов с дубликатами */}
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => (
                <button
                  key={`${option}-${index}`}
                  type="button"
                  onClick={() => handleSelect(option)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-green-50 transition-colors"
                >
                  {option}
                </button>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-gray-400 text-center bg-white">
                No results
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}