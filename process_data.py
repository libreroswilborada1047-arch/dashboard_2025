"""
Data Processing Script for Sales & Stock Analysis Dashboard
Reads CSV files, normalizes data, and outputs JSON for the web app.
"""

import csv
import json
import os
import re
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "dashboard" / "public"
OUTPUT_FILE = DATA_DIR / "data.json"
SALES_DIR = BASE_DIR / "xlsx a csv" / "xlsx a csv"
STOCK_FILE = BASE_DIR / "xlsx a csv" / "stock 30122025.csv"

MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 
          'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

def parse_price(price_str):
    """Parse price string like '$ 70.000,00' to float."""
    if not price_str:
        return 0.0
    # Remove $ and spaces
    clean = price_str.replace('$', '').replace(' ', '').strip()
    # Handle European format: 70.000,00 -> 70000.00
    if ',' in clean:
        parts = clean.split(',')
        integer_part = parts[0].replace('.', '')
        decimal_part = parts[1] if len(parts) > 1 else '00'
        return float(f"{integer_part}.{decimal_part}")
    else:
        return float(clean.replace('.', '')) if clean else 0.0

def parse_stock_file():
    """Parse the stock CSV file."""
    products = []
    
    # Try UTF-8 first, then fallback encodings
    for encoding in ['utf-8', 'latin-1', 'cp1252']:
        try:
            with open(STOCK_FILE, 'r', encoding=encoding) as f:
                reader = csv.reader(f)
                rows = list(reader)
            break
        except UnicodeDecodeError:
            continue
    else:
        print(f"Error: Could not decode stock file")
        return products
    
    for row in rows:
            if len(row) < 9:
                continue
            
            # Skip empty rows or header-like rows
            isbn = row[0].strip() if row[0] else ''
            if not isbn or isbn.lower() in ['isbn', 'código', 'codigo']:
                continue
            
            try:
                # New format: ISBN[0], Title[1], Author[2], Editorial[3], Proveedor[4], Precio[5], Materia[6], Stock[7], DÃ­as[8]
                supplier = row[4].strip() if len(row) > 4 else ''
                if 'EMPAQUES Y CARTONES' in supplier.upper():
                    continue
                    
                product = {
                    'isbn': isbn,
                    'title': row[1].strip() if len(row) > 1 else '',
                    'author': row[2].strip() if len(row) > 2 else '',
                    'publisher': row[3].strip() if len(row) > 3 else '',
                    'supplier': supplier,
                    'price': parse_price(row[5]) if len(row) > 5 else 0,
                    'category': row[6].strip() if len(row) > 6 else '',
                    'stock': int(row[7]) if len(row) > 7 and row[7].strip().lstrip('-').isdigit() else 0,
                    'age_days': int(row[8]) if len(row) > 8 and row[8].strip().isdigit() else 0,
                }
                products.append(product)
            except (ValueError, IndexError) as e:
                continue
    
    return products

def parse_sales_file(filepath, month_name):
    """Parse a monthly sales CSV file."""
    sales = []
    
    # Try UTF-8 first, then latin-1
    content = None
    for encoding in ['utf-8', 'latin-1', 'cp1252']:
        try:
            with open(filepath, 'r', encoding=encoding) as f:
                content = f.read()
            break
        except UnicodeDecodeError:
            continue
    
    if content is None:
        print(f"Error: Could not decode {filepath}")
        return sales
    
    # Auto-detect delimiter (semicolon or comma)
    first_lines = content[:500]
    delimiter = ';' if first_lines.count(';') > first_lines.count(',') else ','
    
    reader = csv.reader(content.splitlines(), delimiter=delimiter)
    rows = list(reader)
    
    # Find the header row (contains 'Código')
    header_idx = None
    for i, row in enumerate(rows):
        if len(row) > 0 and row[0] == 'Código':
            header_idx = i
            break
    
    if header_idx is None:
        print(f"Warning: Could not find header in {filepath}")
        return sales
    
    # Data starts 2 rows after header (skip the sub-header)
    data_start = header_idx + 2
    
    for row in rows[data_start:]:
        if len(row) < 12:
            continue
        
        code = row[0].strip() if row[0] else ''
        if not code:
            continue
        
        try:
            # Columns: Código, ISBN, Título, Autor, Editorial, Proveedor, Precio, 
            #          Wilborada Ventas, Wilborada Total$, Wilborada Stock, Wilborada Orig.Cons.,
            #          Total Ventas, Total $, Total Stock, Total Orig.Cons.
            wilborada_ventas = int(row[7]) if len(row) > 7 and row[7].strip().lstrip('-').isdigit() else 0
            wilborada_total = parse_price(row[8]) if len(row) > 8 else 0
            total_ventas = int(row[11]) if len(row) > 11 and row[11].strip().lstrip('-').isdigit() else 0
            total_monto = parse_price(row[12]) if len(row) > 12 else 0
            
            sale = {
                'code': code,
                'isbn': row[1].strip() if len(row) > 1 else '',
                'title': row[2].strip() if len(row) > 2 else '',
                'author': row[3].strip() if len(row) > 3 else '',
                'publisher': row[4].strip() if len(row) > 4 else '',
                'price': parse_price(row[6]) if len(row) > 6 else 0,
                'month': month_name,
                'quantity': wilborada_ventas,
                'total': wilborada_total,
            }
            
            if sale['quantity'] > 0:
                sales.append(sale)
        except (ValueError, IndexError) as e:
            continue
    
    return sales

def main():
    print("Processing data files...")
    
    # Parse stock
    print("Reading stock file...")
    stock_data = parse_stock_file()
    print(f"  Found {len(stock_data)} products in stock")
    
    # Parse sales
    all_sales = []
    monthly_summary = []
    
    for i, month in enumerate(MONTHS):
        filepath = SALES_DIR / f"{month}.csv"
        if filepath.exists():
            print(f"Reading {month}.csv...")
            sales = parse_sales_file(filepath, month)
            all_sales.extend(sales)
            
            # Monthly summary
            month_total_qty = sum(s['quantity'] for s in sales)
            month_total_amount = sum(s['total'] for s in sales)
            monthly_summary.append({
                'month': month,
                'monthIndex': i + 1,
                'totalQuantity': month_total_qty,
                'totalAmount': month_total_amount,
                'uniqueProducts': len(set(s['isbn'] for s in sales))
            })
            print(f"  {month}: {month_total_qty} units sold, ${month_total_amount:,.0f}")
        else:
            print(f"Warning: {filepath} not found")
    
    # Calculate KPIs
    total_sales_qty = sum(m['totalQuantity'] for m in monthly_summary)
    total_sales_amount = sum(m['totalAmount'] for m in monthly_summary)
    total_stock = sum(p['stock'] for p in stock_data)
    total_stock_value = sum(p['stock'] * p['price'] for p in stock_data)
    
    # Top sellers and product lookup
    product_sales = {}
    
    # Create a lookup for stock metadata
    stock_lookup = {p['isbn']: p for p in stock_data if p['isbn']}
    
    # Common non-product items to exclude from Top Sellers
    EXCLUDE_CODES = {'ENVIO', 'BOLSA', 'ENVÍO', 'BOLSAS', 'SEPARADOR', 'TOTAL', 'SUBTOTAL', 'DOMICILIO', 'PROPINA'}
    BLACKLIST_TERMS = ['SEPARADOR', 'BOLSA', 'COPA', 'PIN', 'CUADERNO', 'LIBRETA', 'SUSCRIPCION', 'VENCIMIENTO', 'REGALO', 'BONO', 'TALLER', 'ACCESORIO']

    for sale in all_sales:
        code = sale['code']
        isbn = sale['isbn']
        key = isbn or code
        title_check = sale['title'].upper()
        
        if (key.upper() in EXCLUDE_CODES or 
            any(x in code.upper() for x in ['TOTAL', 'SUBTOTAL', 'RESUMEN']) or
            any(term in title_check for term in BLACKLIST_TERMS)):
            continue
            
        if key not in product_sales:
            title = sale['title']
            author = sale['author']
            publisher = sale['publisher']
            category = 'Sin categoría'
            supplier = 'Sin proveedor'
            
            if key in stock_lookup:
                title = title or stock_lookup[key]['title']
                author = author or stock_lookup[key]['author']
                publisher = publisher or stock_lookup[key]['publisher']
                category = stock_lookup[key]['category'] or category
                supplier = stock_lookup[key]['supplier'] or supplier
                
            product_sales[key] = {
                'isbn': isbn,
                'title': title,
                'author': author,
                'publisher': publisher,
                'category': category,
                'supplier': supplier,
                'quantity': 0,
                'total': 0
            }
        product_sales[key]['quantity'] += sale['quantity']
        product_sales[key]['total'] += sale['total']
    
    # Sort top sellers
    top_sellers_all = sorted([p for p in product_sales.values() if p['title']], key=lambda x: x['quantity'], reverse=True)
    top_sellers = top_sellers_all[:100]

    # Calculate Top Sellers PER MONTH
    print("Calculating top sellers per month...")
    monthly_top_sellers = {month: {} for month in MONTHS}
    
    for sale in all_sales:
        month = sale['month']
        isbn = sale['isbn']
        code = sale['code']
        key = isbn or code
        title_check = sale['title'].upper()
        
        # Apply same filters as global top sellers
        if (key.upper() in EXCLUDE_CODES or 
            any(x in code.upper() for x in ['TOTAL', 'SUBTOTAL', 'RESUMEN']) or
            any(term in title_check for term in BLACKLIST_TERMS)):
            continue
            
        if key not in monthly_top_sellers[month]:
            title = sale['title']
            author = sale['author']
            publisher = sale['publisher']
            
            if key in stock_lookup:
                title = title or stock_lookup[key]['title']
                author = author or stock_lookup[key]['author']
                publisher = publisher or stock_lookup[key]['publisher']
                
            monthly_top_sellers[month][key] = {
                'isbn': isbn,
                'title': title,
                'author': author,
                'publisher': publisher,
                'quantity': 0,
                'total': 0
            }
        monthly_top_sellers[month][key]['quantity'] += sale['quantity']
        monthly_top_sellers[month][key]['total'] += sale['total']

    # Update monthly_summary with top sellers
    for m in monthly_summary:
        month_name = m['month']
        # Filter products with actual titles
        month_top = sorted([p for p in monthly_top_sellers[month_name].values() if p['title'].strip()], 
                          key=lambda x: x['quantity'], reverse=True)[:10]
        m['topSellers'] = month_top
    
    # Category breakdown (from stock)
    categories = {}
    for p in stock_data:
        cat = p['category'] or 'Sin categoría'
        if cat not in categories:
            categories[cat] = {'count': 0, 'stock': 0, 'value': 0, 'sales': 0}
        categories[cat]['count'] += 1
        categories[cat]['stock'] += p['stock']
        categories[cat]['value'] += p['stock'] * p['price']
    
    # Add top sellers per category
    for cat in categories:
        cat_top = [p for p in top_sellers_all if p['category'] == cat][:10]
        categories[cat]['topSellers'] = cat_top
        categories[cat]['sales'] = sum(p['quantity'] for p in top_sellers_all if p['category'] == cat)

    category_list = [{'name': k, **v} for k, v in sorted(categories.items(), key=lambda x: x[1]['stock'], reverse=True)]
    
    # Supplier breakdown
    suppliers = {}
    for p in stock_data:
        sup = p['supplier'] or 'Sin proveedor'
        if sup not in suppliers:
            suppliers[sup] = {'count': 0, 'stock': 0, 'value': 0, 'sales': 0}
        suppliers[sup]['count'] += 1
        suppliers[sup]['stock'] += p['stock']
        suppliers[sup]['value'] += p['stock'] * p['price']
    
    # Add sales to suppliers
    for p_key, sale_data in product_sales.items():
        sup = sale_data['supplier']
        if sup in suppliers:
            suppliers[sup]['sales'] += sale_data['quantity']

    supplier_list = [{'name': k, **v} for k, v in sorted(suppliers.items(), key=lambda x: x[1]['stock'], reverse=True)]
    
    # Publisher breakdown
    publishers = {}
    for p in stock_data:
        pub = p['publisher'] or 'Sin editorial'
        if pub not in publishers:
            publishers[pub] = {'count': 0, 'stock': 0, 'value': 0}
        publishers[pub]['count'] += 1
        publishers[pub]['stock'] += p['stock']
        publishers[pub]['value'] += p['stock'] * p['price']
    
    publisher_list = [{'name': k, **v} for k, v in sorted(publishers.items(), key=lambda x: x[1]['stock'], reverse=True)[:15]]
    
    # Stock Control Analysis
    sales_by_product = {k: v['quantity'] for k, v in product_sales.items()}
    
    over_stock = []
    dead_stock = []
    under_stock = []
    optimal_stock = []
    
    for product in stock_data:
        isbn = product['isbn']
        stock = product['stock']
        if stock <= 0:
            continue
        
        annual_sales = sales_by_product.get(isbn, 0)
        monthly_sales_rate = annual_sales / 12 if annual_sales else 0
        months_of_inventory = stock / monthly_sales_rate if monthly_sales_rate > 0 else 9999
        stock_age = product.get('age_days', 0)
        
        product_analysis = {
            'isbn': isbn,
            'title': product['title'],
            'author': product['author'],
            'category': product['category'],
            'publisher': product['publisher'],
            'supplier': product['supplier'],
            'stock': stock,
            'price': product['price'],
            'stockValue': stock * product['price'],
            'annualSales': annual_sales,
            'monthlySalesRate': round(monthly_sales_rate, 2),
            'monthsOfInventory': round(months_of_inventory, 1) if months_of_inventory < 9999 else "> 12",
            'stockAge': stock_age
        }
        
        if annual_sales == 0:
            dead_stock.append(product_analysis)
        elif months_of_inventory > 12:
            over_stock.append(product_analysis)
        elif months_of_inventory < 2 and monthly_sales_rate > 0:
            under_stock.append(product_analysis)
        else:
            optimal_stock.append(product_analysis)
    
    over_stock = sorted(over_stock, key=lambda x: x['stockValue'], reverse=True)
    dead_stock = sorted(dead_stock, key=lambda x: x['stockValue'], reverse=True)
    under_stock = sorted(under_stock, key=lambda x: x['annualSales'], reverse=True)
    
    # Build output
    output = {
        'kpis': {
            'totalSalesQuantity': total_sales_qty,
            'totalSalesAmount': total_sales_amount,
            'totalStock': total_stock,
            'totalStockValue': total_stock_value,
            'uniqueProductsInStock': len(stock_data),
            'averageMonthlyRevenue': total_sales_amount / 12 if total_sales_amount else 0,
        },
        'monthlySales': monthly_summary,
        'topSellers': top_sellers,
        'categories': category_list[:20],
        'suppliers': supplier_list[:20],
        'publishers': publisher_list,
        'stockControl': {
            'overStock': over_stock,
            'deadStock': dead_stock,
            'underStock': under_stock,
            'overStockCount': len(over_stock),
            'deadStockCount': len(dead_stock),
            'underStockCount': len(under_stock),
            'overStockValue': sum(p['stockValue'] for p in over_stock),
            'deadStockValue': sum(p['stockValue'] for p in dead_stock),
        },
        'stockProducts': stock_data[:500],
        'allSales': all_sales[:1000],
    }

    
    # Ensure output directory exists
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    
    # Write JSON
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    
    print(f"\nData saved to {OUTPUT_FILE}")
    print(f"\nSummary:")
    print(f"  Total products in stock: {len(stock_data)}")
    print(f"  Total stock units: {total_stock:,}")
    print(f"  Total stock value: ${total_stock_value:,.0f}")
    print(f"  Total sales (year): {total_sales_qty:,} units")
    print(f"  Total revenue (year): ${total_sales_amount:,.0f}")

if __name__ == '__main__':
    main()
