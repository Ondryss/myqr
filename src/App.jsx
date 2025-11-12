import React, { useState, useEffect } from "react";

// Main App - Amazon QR Tracker
export default function App() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    status: "vše",
    category: "vše",
    showCosts: false,
  });
  const [newItem, setNewItem] = useState({
    amazonLink: "",
    purchaseDate: "",
    purchasePrice: "",
    discount: "",
    finalPrice: "",
    salePrice: "",
    saleDiscount: "",
    saleFinal: "",
    profit: "",
    customer: "",
    category: "",
    listed: false,
    sold: false,
    adLinks: [""],
  });
  const [newCategory, setNewCategory] = useState("");

  useEffect(() => {
    const savedItems = localStorage.getItem("items");
    const savedCategories = localStorage.getItem("categories");
    if (savedItems) setItems(JSON.parse(savedItems));
    if (savedCategories) setCategories(JSON.parse(savedCategories));
  }, []);

  useEffect(() => {
    localStorage.setItem("items", JSON.stringify(items));
  }, [items]);
  useEffect(() => {
    localStorage.setItem("categories", JSON.stringify(categories));
  }, [categories]);

  const addItem = () => {
    if (!newItem.category) {
      alert("Vyber kategorii.");
      return;
    }
    const discount = parseFloat(newItem.discount) || 0;
    const purchasePrice = parseFloat(newItem.purchasePrice) || 0;
    const finalPrice = purchasePrice - discount;
    const saleDiscount = parseFloat(newItem.saleDiscount) || 0;
    const salePrice = parseFloat(newItem.salePrice) || 0;
    const saleFinal = salePrice - saleDiscount;
    const profit = saleFinal - finalPrice;

    const item = {
      ...newItem,
      id: Date.now(),
      finalPrice,
      saleFinal,
      profit,
    };
    setItems([...items, item]);
    setNewItem({
      amazonLink: "",
      purchaseDate: "",
      purchasePrice: "",
      discount: "",
      finalPrice: "",
      salePrice: "",
      saleDiscount: "",
      saleFinal: "",
      profit: "",
      customer: "",
      category: "",
      listed: false,
      sold: false,
      adLinks: [""],
    });
  };

  const deleteItem = (id) => {
    if (window.confirm("Opravdu chceš smazat tuto položku?")) {
      setItems(items.filter((i) => i.id !== id));
    }
  };

  const updateItem = (id, changes) => {
    setItems(items.map((i) => (i.id === id ? { ...i, ...changes } : i)));
  };

  const addCategory = () => {
    if (!newCategory.trim()) return;
    if (categories.find((c) => c === newCategory.trim())) {
      alert("Kategorie už existuje.");
      return;
    }
    setCategories([...categories, newCategory.trim()]);
    setNewCategory("");
  };

  const deleteCategory = (cat) => {
    const hasItems = items.some((i) => i.category === cat);
    if (hasItems) {
      alert("Nelze smazat kategorii, která obsahuje zboží.");
      return;
    }
    if (window.confirm(`Opravdu chceš smazat kategorii ${cat}?`)) {
      setCategories(categories.filter((c) => c !== cat));
    }
  };

  const handleScanQR = async () => {
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("qr-reader");
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 250 },
        (decodedText) => {
          setNewItem((prev) => ({ ...prev, amazonLink: decodedText }));
          scanner.stop();
          alert("QR kód načten!");
        },
        (err) => console.warn(err)
      );
    } catch (err) {
      alert("Nelze načíst kameru. Vložte odkaz ručně.");
      console.error(err);
    }
  };

  const filteredItems = items.filter((i) => {
    let matchStatus =
      filters.status === "vše" ||
      (filters.status === "neinzerované" && !i.listed && !i.sold) ||
      (filters.status === "inzerované" && i.listed && !i.sold) ||
      (filters.status === "prodané" && i.sold);
    let matchCategory =
      filters.category === "vše" || i.category === filters.category;
    return matchStatus && matchCategory;
  });

  const totalBuy = filteredItems.reduce((sum, i) => sum + (i.finalPrice || 0), 0);
  const totalSell = filteredItems.reduce(
    (sum, i) => sum + (i.saleFinal || 0),
    0
  );
  const totalProfit = totalSell - totalBuy;

  const exportCSV = () => {
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        [
          "Odkaz",
          "Cena nákupu",
          "Sleva",
          "Konečná cena",
          "Cena prodeje",
          "Sleva při prodeji",
          "Finální prodej",
          "Zisk",
          "Kategorie",
          "Zákazník",
          "Datum nákupu",
        ],
        ...items.map((i) => [
          i.amazonLink,
          i.purchasePrice,
          i.discount,
          i.finalPrice,
          i.salePrice,
          i.saleDiscount,
          i.saleFinal,
          i.profit,
          i.category,
          i.customer,
          i.purchaseDate,
        ]),
      ]
        .map((r) => r.join(";"))
        .join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = "zbozi.csv";
    link.click();
  };

  const getRowColor = (item) => {
    if (item.sold) return "#fff9c4";
    if (item.listed) return "#c8e6c9";
    return "#ffcdd2";
  };

  return (
    <div className="p-4 max-w-5xl mx-auto text-sm">
      <h1 className="text-2xl font-bold mb-3">📦 Amazon QR Tracker</h1>

      <div className="border rounded p-3 mb-4">
        <h2 className="font-semibold mb-2">Přidat zboží</h2>
        <div className="flex flex-col gap-2">
          <button onClick={handleScanQR} className="bg-blue-500 text-white rounded p-2 w-40">
            📷 Načíst QR
          </button>
          <div id="qr-reader" className="w-60 h-60"></div>
          <input
            placeholder="Odkaz na Amazon.de"
            value={newItem.amazonLink}
            onChange={(e) =>
              setNewItem({ ...newItem, amazonLink: e.target.value })
            }
            className="border p-1"
          />
          <input
            type="number"
            placeholder="Cena nákupu (Kč)"
            value={newItem.purchasePrice}
            onChange={(e) =>
              setNewItem({ ...newItem, purchasePrice: e.target.value })
            }
            className="border p-1"
          />
          <input
            type="number"
            placeholder="Sleva při nákupu (Kč)"
            value={newItem.discount}
            onChange={(e) => setNewItem({ ...newItem, discount: e.target.value })}
            className="border p-1"
          />
          <input
            type="number"
            placeholder="Cena prodeje (Kč)"
            value={newItem.salePrice}
            onChange={(e) =>
              setNewItem({ ...newItem, salePrice: e.target.value })
            }
            className="border p-1"
          />
          <input
            type="number"
            placeholder="Sleva při prodeji (Kč)"
            value={newItem.saleDiscount}
            onChange={(e) =>
              setNewItem({ ...newItem, saleDiscount: e.target.value })
            }
            className="border p-1"
          />
          <input
            type="text"
            placeholder="Zákazník"
            value={newItem.customer}
            onChange={(e) =>
              setNewItem({ ...newItem, customer: e.target.value })
            }
            className="border p-1"
          />
          <input
            type="date"
            value={newItem.purchaseDate}
            onChange={(e) =>
              setNewItem({ ...newItem, purchaseDate: e.target.value })
            }
            className="border p-1"
          />
          <select
            value={newItem.category}
            onChange={(e) =>
              setNewItem({ ...newItem, category: e.target.value })
            }
            className="border p-1"
          >
            <option value="">Vyber kategorii</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button
            onClick={addItem}
            className="bg-green-500 text-white rounded p-2"
          >
            ➕ Přidat zboží
          </button>
        </div>
      </div>

      <div className="border rounded p-3 mb-4">
        <h2 className="font-semibold mb-2">Kategorie</h2>
        <div className="flex gap-2 mb-2">
          <input
            placeholder="Nová kategorie"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="border p-1 flex-grow"
          />
          <button
            onClick={addCategory}
            className="bg-blue-500 text-white rounded p-2"
          >
            ➕ Přidat
          </button>
        </div>
        <ul>
          {categories.map((c) => (
            <li key={c} className="flex justify-between border-b py-1">
              {c}
              <button
                onClick={() => deleteCategory(c)}
                className="text-red-500"
              >
                🗑️
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="border rounded p-3 mb-4 flex flex-wrap gap-2 items-center">
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="border p-1"
        >
          <option value="vše">Vše</option>
          <option value="neinzerované">Neinzerované</option>
          <option value="inzerované">Inzerované</option>
          <option value="prodané">Prodané</option>
        </select>
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="border p-1"
        >
          <option value="vše">Všechny kategorie</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={filters.showCosts}
            onChange={(e) =>
              setFilters({ ...filters, showCosts: e.target.checked })
            }
          />{" "}
          Zobrazit nákupní ceny
        </label>
        <button
            onClick={exportCSV}
            className="bg-gray-300 rounded p-2 text-sm ml-auto"
          >
            ⬇️ Export CSV
          </button>
      </div>

      <div className="border rounded p-3 mb-4 bg-gray-50">
        <b>Souhrn:</b> {filteredItems.length} položek | Celkem nákup:{" "}
        {totalBuy} Kč | Prodej: {totalSell} Kč | Zisk: {totalProfit} Kč
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Amazon</th>
            {filters.showCosts && <th>Nákup</th>}
            <th>Prodej</th>
            {filters.showCosts && <th>Zisk</th>}
            <th>Kategorie</th>
            <th>Stav</th>
            <th>Akce</th>
          </tr>
        </thead>
        <tbody>
          {filteredItems.map((i) => (
            <tr key={i.id} style={{ background: getRowColor(i) }}>
              <td>
                <a href={i.amazonLink} target="_blank" rel="noreferrer">
                  Odkaz
                </a>
              </td>
              {filters.showCosts && <td>{i.finalPrice} Kč</td>}
              <td>{i.saleFinal} Kč</td>
              {filters.showCosts && <td>{i.profit} Kč</td>}
              <td>{i.category}</td>
              <td>
                {i.sold
                  ? "Prodáno"
                  : i.listed
                  ? "Inzerované"
                  : "Neinzerované"}
              </td>
              <td>
                <button
                  onClick={() =>
                    updateItem(i.id, { listed: !i.listed, sold: false })
                  }
                >
                  📢
                </button>
                <button onClick={() => updateItem(i.id, { sold: !i.sold })}>
                  💰
                </button>
                <button onClick={() => deleteItem(i.id)}>🗑️</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
