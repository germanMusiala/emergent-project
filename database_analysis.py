#!/usr/bin/env python3
"""
Database Content Analysis for Visual Selection Flow
Analyzes what brands and models are currently available in the database.
"""

import requests
import sys
from collections import defaultdict

class DatabaseContentAnalyzer:
    def __init__(self, base_url="https://autozone-2.preview.emergentagent.com/api"):
        self.base_url = base_url

    def analyze_database_content(self):
        """Analyze what brands and models are currently in the database"""
        print("\n🔍 ANALYZING DATABASE CONTENT FOR VISUAL SELECTION FLOW")
        print("=" * 60)
        
        # Get all approved car parts
        url = f"{self.base_url}/car-parts?status=approved"
        
        try:
            response = requests.get(url)
            if response.status_code == 200:
                parts = response.json()
                print(f"✅ Found {len(parts)} approved car parts in database")
                
                if len(parts) == 0:
                    print("⚠️ No approved car parts found in database")
                    return
                
                # Analyze brands and models
                brand_models = defaultdict(set)
                brand_counts = defaultdict(int)
                categories = defaultdict(int)
                
                for part in parts:
                    brand = part.get('car_brand', 'Unknown')
                    model = part.get('car_model', 'Unknown')
                    category = part.get('category', 'Other')
                    
                    # Handle None values
                    if brand is None:
                        brand = 'Unknown'
                    if model is None:
                        model = 'Unknown'
                    if category is None:
                        category = 'Other'
                    
                    brand_models[brand].add(model)
                    brand_counts[brand] += 1
                    categories[category] += 1
                
                # Display brand analysis
                print(f"\n📊 BRAND ANALYSIS:")
                print("=" * 40)
                for brand, count in sorted(brand_counts.items(), key=lambda x: x[1], reverse=True):
                    models = list(brand_models[brand])
                    print(f"{brand:15} | {count:3} parts | {len(models):2} models")
                    if len(models) <= 3:
                        print(f"                | Models: {', '.join(models)}")
                    else:
                        print(f"                | Models: {', '.join(models[:3])}... (+{len(models)-3} more)")
                
                # Display category analysis
                print(f"\n📊 CATEGORY ANALYSIS:")
                print("=" * 40)
                for category, count in sorted(categories.items(), key=lambda x: x[1], reverse=True):
                    print(f"{category:15} | {count:3} parts")
                
                # Check for target brands
                target_brands = ["Volvo", "Scania", "MAN", "Chery", "Geely", "JAC", "Foton"]
                print(f"\n🎯 TARGET BRANDS ANALYSIS:")
                print("=" * 40)
                found_target_brands = []
                missing_target_brands = []
                
                for brand in target_brands:
                    if brand in brand_counts:
                        found_target_brands.append(brand)
                        print(f"✅ {brand:12} | {brand_counts[brand]:3} parts | {len(brand_models[brand]):2} models")
                    else:
                        missing_target_brands.append(brand)
                        print(f"❌ {brand:12} | No data")
                
                print(f"\n📈 SUMMARY:")
                print(f"   • Total brands in database: {len(brand_counts)}")
                print(f"   • Total models in database: {sum(len(models) for models in brand_models.values())}")
                print(f"   • Target brands found: {len(found_target_brands)}/{len(target_brands)}")
                print(f"   • Target brands missing: {len(missing_target_brands)}/{len(target_brands)}")
                
                if missing_target_brands:
                    print(f"\n⚠️ MISSING TARGET BRANDS: {', '.join(missing_target_brands)}")
                
                if found_target_brands:
                    print(f"\n✅ AVAILABLE TARGET BRANDS: {', '.join(found_target_brands)}")
                else:
                    print(f"\n❌ NO TARGET BRANDS AVAILABLE")
                
                # Recommendations
                print(f"\n💡 RECOMMENDATIONS FOR VISUAL SELECTION FLOW:")
                if len(missing_target_brands) == len(target_brands):
                    print("   • Add sample car parts data for target brands (Volvo, Scania, MAN, Chery, Geely, JAC, Foton)")
                    print("   • Each brand should have at least 2-3 different models")
                    print("   • Each model should have parts in different categories (Engine, Brakes, etc.)")
                elif len(missing_target_brands) > 0:
                    print(f"   • Add data for missing brands: {', '.join(missing_target_brands)}")
                    print("   • Ensure each brand has multiple models and categories")
                else:
                    print("   • All target brands are available!")
                    print("   • Visual selection flow should work properly")
                
            else:
                print(f"❌ Failed to fetch car parts: {response.status_code}")
                print(f"Response: {response.text[:200]}")
                
        except Exception as e:
            print(f"❌ Error analyzing database: {str(e)}")

if __name__ == "__main__":
    analyzer = DatabaseContentAnalyzer()
    analyzer.analyze_database_content()