'use client';

import { useState, useRef, useEffect } from 'react';

interface Option {
  id: number;
  label: string;
}

interface MultiSelectDropdownProps {
  placeholder: string;
  options: Option[];
  selected: number[];
  onChange: (ids: number[]) => void;
}

export default function MultiSelectDropdown({ placeholder, options = [], selected = [], onChange }: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  const toggle = (id: number) => {
    onChange(selected.includes(id) ? selected.filter(s => s !== id) : [...selected, id]);
  };

  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(search.trim().toLowerCase())
  );

  const label = selected.length > 0
    ? `${selected.length} selected`
    : placeholder;

  return (
    <div className="relative w-full font-normal" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-left font-normal focus:outline-none focus:ring-1 focus:ring-[#4ecb71] flex justify-between items-center shadow-sm cursor-pointer"
      >
        <span className={`truncate ${selected.length > 0 ? 'text-gray-800' : 'text-gray-400'}`}>
          {label}
        </span>
        <svg className={`w-4 h-4 text-gray-400 shrink-0 ml-1 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl flex flex-col overflow-hidden">
          {/* Зафиксированное поле поиска */}
          <div className="p-2 border-b border-gray-100 bg-white">
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-gray-50 border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#4ecb71] text-gray-800"
              autoFocus
            />
          </div>

          {/* Скроллируемый список элементов */}
          <div className="max-h-52 overflow-y-auto p-2 flex flex-col gap-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map(opt => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2 text-sm font-normal text-gray-700 hover:bg-green-50 px-3 py-2 rounded-md cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(opt.id)}
                    onChange={() => toggle(opt.id)}
                    className="rounded border-gray-300 text-[#4ecb71] focus:ring-[#4ecb71] cursor-pointer"
                  />
                  <span className="select-none">{opt.label}</span>
                </label>
              ))
            ) : (
              <div className="px-3 py-4 text-sm text-gray-400 text-center">
                No results found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}