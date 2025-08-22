# Data Ingestion Guide for Kelly Chat Assistant

This guide covers data formats, scraping strategies, and efficient data preparation for maximum RAG performance.

## Supported Data Formats

### 1. JSON Structure Examples

#### **Product Catalog**
```json
{
  "products": [
    {
      "id": "prod_001",
      "name": "Premium Laptop",
      "description": "High-performance laptop with 16GB RAM and SSD storage",
      "category": "Electronics",
      "price": 1299.99,
      "specifications": {
        "processor": "Intel i7",
        "memory": "16GB DDR4",
        "storage": "512GB SSD"
      },
      "features": ["Fast boot", "Long battery life", "Lightweight design"],
      "image_url": "https://example.com/laptop.jpg",
      "product_url": "https://example.com/products/laptop"
    }
  ]
}
```

#### **Knowledge Base Articles**
```json
{
  "articles": [
    {
      "id": "kb_001",
      "title": "How to Setup Email Configuration",
      "content": "Step-by-step guide to configure email settings...",
      "category": "Technical Support",
      "tags": ["email", "configuration", "setup"],
      "author": "Support Team",
      "last_updated": "2024-01-15",
      "difficulty": "beginner",
      "related_articles": ["kb_002", "kb_003"]
    }
  ]
}
```

#### **Customer Support FAQ**
```json
{
  "faqs": [
    {
      "id": "faq_001",
      "question": "How do I reset my password?",
      "answer": "Click on 'Forgot Password' on the login page and follow the instructions sent to your email.",
      "category": "Account Management",
      "priority": "high",
      "keywords": ["password", "reset", "login", "account"]
    }
  ]
}
```

#### **Company Information**
```json
{
  "company": {
    "name": "TechCorp Solutions",
    "description": "Leading provider of enterprise software solutions",
    "services": [
      {
        "name": "Cloud Migration",
        "description": "Seamless transition to cloud infrastructure",
        "benefits": ["Cost reduction", "Scalability", "Security"]
      }
    ],
    "contact": {
      "email": "info@techcorp.com",
      "phone": "+1-555-0123",
      "address": "123 Tech Street, Silicon Valley, CA"
    }
  }
}
```

## Web Scraping Strategies

### 1. Target Data Sources

#### **High-Value Targets**
- **Documentation sites**: Confluence, GitBook, Notion
- **E-commerce**: Product pages, reviews, specifications
- **Support portals**: Zendesk, Intercom, custom help centers
- **Company websites**: About pages, service descriptions
- **Industry resources**: Whitepapers, case studies, blogs

#### **Content Prioritization**
1. **Primary content**: Main text, descriptions, specifications
2. **Structured data**: Tables, lists, key-value pairs
3. **Metadata**: Titles, categories, tags, dates
4. **Links**: Related content, product URLs, documentation

### 2. Efficient Scraping Tools

#### **Python-based Solutions**
```python
# requirements.txt
beautifulsoup4==4.12.2
requests==2.31.0
scrapy==2.11.0
selenium==4.15.0
playwright==1.40.0
```

#### **Basic Scraping Script**
```python
import requests
from bs4 import BeautifulSoup
import json
import time

def scrape_knowledge_base(base_url, max_pages=50):
    articles = []
    
    for page in range(1, max_pages + 1):
        url = f"{base_url}/page/{page}"
        
        try:
            response = requests.get(url, timeout=10)
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Extract articles
            for article in soup.find_all('article', class_='kb-article'):
                data = {
                    "id": article.get('data-id'),
                    "title": article.find('h2').text.strip(),
                    "content": article.find('div', class_='content').text.strip(),
                    "category": article.find('span', class_='category').text.strip(),
                    "url": article.find('a')['href']
                }
                articles.append(data)
            
            # Rate limiting
            time.sleep(1)
            
        except Exception as e:
            print(f"Error scraping page {page}: {e}")
            continue
    
    return {"articles": articles}
```

### 3. Advanced Scraping with Playwright

#### **Dynamic Content Scraping**
```python
from playwright.sync_api import sync_playwright
import json

def scrape_spa_content(url):
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        
        # Navigate and wait for content
        page.goto(url)
        page.wait_for_selector('.content-loaded')
        
        # Extract data
        products = []
        product_cards = page.query_selector_all('.product-card')
        
        for card in product_cards:
            product = {
                "name": card.query_selector('h3').inner_text(),
                "price": card.query_selector('.price').inner_text(),
                "description": card.query_selector('.description').inner_text(),
                "image_url": card.query_selector('img').get_attribute('src')
            }
            products.append(product)
        
        browser.close()
        return {"products": products}
```

## HTML Parsing Strategies

### 1. Content Extraction Patterns

#### **Semantic HTML Targeting**
```python
def extract_structured_content(html):
    soup = BeautifulSoup(html, 'html.parser')
    
    # Target semantic elements
    content = {
        "title": soup.find('h1').text if soup.find('h1') else None,
        "headings": [h.text for h in soup.find_all(['h2', 'h3', 'h4'])],
        "paragraphs": [p.text for p in soup.find_all('p')],
        "lists": [li.text for li in soup.find_all('li')],
        "tables": extract_tables(soup),
        "links": [{"text": a.text, "url": a.get('href')} for a in soup.find_all('a')]
    }
    
    return content

def extract_tables(soup):
    tables = []
    for table in soup.find_all('table'):
        rows = []
        for tr in table.find_all('tr'):
            row = [td.text.strip() for td in tr.find_all(['td', 'th'])]
            rows.append(row)
        tables.append(rows)
    return tables
```

#### **CSS Selector Targeting**
```python
def extract_by_selectors(soup):
    selectors = {
        "product_name": ".product-title, h1.title, .item-name",
        "price": ".price, .cost, .amount",
        "description": ".description, .summary, .overview",
        "specifications": ".specs table, .specifications, .features"
    }
    
    extracted = {}
    for key, selector in selectors.items():
        elements = soup.select(selector)
        extracted[key] = [el.text.strip() for el in elements]
    
    return extracted
```

### 2. Data Cleaning and Normalization

#### **Text Processing Pipeline**
```python
import re

def clean_extracted_text(text):
    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text)
    
    # Remove special characters but keep punctuation
    text = re.sub(r'[^\w\s\.\,\!\?\-\(\)]', '', text)
    
    # Fix common encoding issues
    text = text.replace('â€™', "'").replace('â€œ', '"').replace('â€', '"')
    
    return text.strip()

def normalize_data(raw_data):
    normalized = {}
    
    for key, value in raw_data.items():
        if isinstance(value, str):
            normalized[key] = clean_extracted_text(value)
        elif isinstance(value, list):
            normalized[key] = [clean_extracted_text(str(item)) for item in value]
        else:
            normalized[key] = value
    
    return normalized
```

## Optimal Data Preparation

### 1. JSON Structure for Kelly Chat Assistant

#### **Recommended Format**
```json
{
  "data_source": "company_knowledge_base",
  "last_updated": "2024-01-15T10:30:00Z",
  "items": [
    {
      "id": "unique_identifier",
      "type": "article|product|faq|service",
      "title": "Clear, descriptive title",
      "content": "Main content for RAG processing",
      "metadata": {
        "category": "Support|Sales|Technical",
        "tags": ["keyword1", "keyword2"],
        "priority": "high|medium|low",
        "url": "source_url",
        "author": "content_author"
      },
      "searchable_fields": [
        "title",
        "content", 
        "category",
        "tags"
      ]
    }
  ]
}
```

### 2. Content Optimization

#### **Text Chunking Strategy**
- **Chunk size**: 500-1000 characters per chunk
- **Overlap**: 100-200 characters between chunks
- **Boundary respect**: Split on sentences, not mid-word
- **Context preservation**: Include titles/headers in chunks

#### **Metadata Enhancement**
```json
{
  "enhanced_metadata": {
    "content_type": "technical_documentation",
    "difficulty_level": "intermediate",
    "target_audience": "developers",
    "last_verified": "2024-01-15",
    "related_topics": ["api", "authentication", "security"],
    "content_quality_score": 0.95
  }
}
```

## Automation Scripts

### 1. Scheduled Data Updates

#### **Cron Job Setup**
```bash
# Update data every 6 hours
0 */6 * * * /usr/bin/python3 /path/to/scraper.py >> /var/log/scraper.log 2>&1
```

#### **Data Pipeline Script**
```python
#!/usr/bin/env python3
import json
import requests
from datetime import datetime

def main():
    # 1. Scrape data from sources
    scraped_data = scrape_all_sources()
    
    # 2. Clean and normalize
    cleaned_data = normalize_data(scraped_data)
    
    # 3. Format for Kelly Chat Assistant
    formatted_data = format_for_kelly(cleaned_data)
    
    # 4. Save to json-rag directory
    output_file = f"public/json-rag/auto-scraped-{datetime.now().strftime('%Y%m%d')}.json"
    with open(output_file, 'w') as f:
        json.dump(formatted_data, f, indent=2)
    
    # 5. Trigger ingestion API
    requests.post('http://localhost:3002/api/ingest')
    
    print(f"Data updated: {len(formatted_data['items'])} items processed")

if __name__ == "__main__":
    main()
```

## Best Practices

### 1. Scraping Ethics
- **Respect robots.txt**: Check site policies
- **Rate limiting**: 1-2 seconds between requests
- **User agents**: Use descriptive, contact-able user agents
- **Terms of service**: Comply with website terms

### 2. Data Quality
- **Validation**: Verify data completeness and accuracy
- **Deduplication**: Remove duplicate content
- **Relevance scoring**: Prioritize high-value content
- **Regular updates**: Keep data fresh and current

### 3. Performance Optimization
- **Parallel processing**: Use threading for multiple sources
- **Caching**: Store intermediate results
- **Incremental updates**: Only process changed content
- **Error handling**: Robust retry mechanisms

## Integration with Kelly Chat Assistant

### 1. File Placement
```bash
# Place JSON files in the correct directory
public/json-rag/
├── company-knowledge.json
├── product-catalog.json
├── support-faqs.json
└── scraped-content.json
```

### 2. Automatic Ingestion
The auto-ingestion system will automatically process any JSON files placed in `public/json-rag/` when the server starts or when the `/api/ingest` endpoint is called.

### 3. Data Verification
```bash
# Check ingested data
curl http://localhost:3002/api/ingest
# Test chat with new data
# Ask Kelly questions about the ingested content
```

This comprehensive approach ensures maximum efficiency in data collection, processing, and integration with your Kelly Chat Assistant's RAG system.
