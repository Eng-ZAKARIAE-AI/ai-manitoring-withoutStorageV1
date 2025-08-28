#!/usr/bin/env node

/**
 * Script de génération des icônes AeroGuard
 * Génère des icônes PNG dans différentes tailles à partir du SVG source
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Tailles d'icônes requises
const ICON_SIZES = [16, 32, 48, 72, 96, 128, 192, 512];

// Vérifier si sharp est installé
let sharp;
try {
  const sharpModule = await import('sharp');
  sharp = sharpModule.default;
} catch (error) {
  console.error('❌ Sharp n\'est pas installé. Installation...');
  console.log('npm install sharp');
  process.exit(1);
}

async function generateIcons() {
  console.log('🎨 Génération des icônes AeroGuard...');
  
  const svgPath = path.join(__dirname, '../client/public/icon.svg');
  const outputDir = path.join(__dirname, '../client/public');
  
  // Vérifier que le SVG source existe
  if (!fs.existsSync(svgPath)) {
    console.error('❌ Fichier SVG source non trouvé:', svgPath);
    process.exit(1);
  }
  
  // Créer le répertoire de sortie s'il n'existe pas
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  try {
    // Lire le SVG source
    const svgBuffer = fs.readFileSync(svgPath);
    
    // Générer chaque taille d'icône
    for (const size of ICON_SIZES) {
      const outputPath = path.join(outputDir, `icon-${size}x${size}.png`);
      
      console.log(`📱 Génération de l'icône ${size}x${size}...`);
      
      await sharp(svgBuffer)
        .resize(size, size)
        .png()
        .toFile(outputPath);
      
      console.log(`✅ Icône ${size}x${size} générée: ${outputPath}`);
    }
    
    // Générer aussi une icône 144x144 pour Windows
    const winIconPath = path.join(outputDir, 'icon-144x144.png');
    await sharp(svgBuffer)
      .resize(144, 144)
      .png()
      .toFile(winIconPath);
    
    console.log(`✅ Icône Windows 144x144 générée: ${winIconPath}`);
    
    console.log('\n🎉 Toutes les icônes ont été générées avec succès!');
    console.log('📁 Emplacement:', outputDir);
    
    // Lister les fichiers générés
    const generatedFiles = fs.readdirSync(outputDir)
      .filter(file => file.startsWith('icon-') && file.endsWith('.png'))
      .sort();
    
    console.log('\n📋 Fichiers générés:');
    generatedFiles.forEach(file => {
      const stats = fs.statSync(path.join(outputDir, file));
      console.log(`   ${file} (${(stats.size / 1024).toFixed(1)} KB)`);
    });
    
  } catch (error) {
    console.error('❌ Erreur lors de la génération des icônes:', error);
    process.exit(1);
  }
}

// Fonction utilitaire pour optimiser les icônes
async function optimizeIcons() {
  console.log('\n🔧 Optimisation des icônes...');
  
  const outputDir = path.join(__dirname, '../client/public');
  
  try {
    const iconFiles = fs.readdirSync(outputDir)
      .filter(file => file.startsWith('icon-') && file.endsWith('.png'));
    
    for (const file of iconFiles) {
      const filePath = path.join(outputDir, file);
      const originalSize = fs.statSync(filePath).size;
      
      await sharp(filePath)
        .png({ quality: 90, compressionLevel: 9 })
        .toFile(filePath + '.tmp');
      
      fs.renameSync(filePath + '.tmp', filePath);
      
      const optimizedSize = fs.statSync(filePath).size;
      const savings = ((originalSize - optimizedSize) / originalSize * 100).toFixed(1);
      
      console.log(`✅ ${file} optimisé: ${(originalSize / 1024).toFixed(1)} KB → ${(optimizedSize / 1024).toFixed(1)} KB (${savings}% d'économie)`);
    }
    
    console.log('🎯 Optimisation terminée!');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'optimisation:', error);
  }
}

// Fonction principale
async function main() {
  try {
    await generateIcons();
    await optimizeIcons();
    
    console.log('\n🚀 AeroGuard est prêt avec toutes ses icônes!');
    console.log('💡 N\'oubliez pas de mettre à jour le manifest.json et index.html');
    
  } catch (error) {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
  }
}

// Exécuter le script
main();
