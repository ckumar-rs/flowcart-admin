#!/usr/bin/env node

/**
 * Script to find hardcoded currency symbols in the codebase
 * Run with: node scripts/find-hardcoded-currency.js
 */

const fs = require('fs');
const path = require('path');

// Patterns to search for
const CURRENCY_PATTERNS = [
  // Hardcoded dollar signs
  /\$[0-9]/g,
  /\$\{[^}]*\}/g,
  /\$\s*[0-9]/g,
  
  // Hardcoded rupee signs
  /₹[0-9]/g,
  /₹\s*[0-9]/g,
  
  // Hardcoded currency codes
  /USD|INR/g,
  
  // Manual formatting
  /\.toFixed\(2\)/g,
  /\.toLocaleString\(\)/g,
  
  // Currency symbols in strings
  /['"`]\$['"`]/g,
  /['"`]₹['"`]/g,
];

// File extensions to check
const FILE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js'];

// Directories to exclude
const EXCLUDE_DIRS = ['node_modules', '.next', 'build', 'dist'];

function findFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      if (!EXCLUDE_DIRS.includes(file)) {
        findFiles(filePath, fileList);
      }
    } else {
      const ext = path.extname(file);
      if (FILE_EXTENSIONS.includes(ext)) {
        fileList.push(filePath);
      }
    }
  });
  
  return fileList;
}

function checkFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const issues = [];
  
  CURRENCY_PATTERNS.forEach((pattern, index) => {
    const matches = content.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const lines = content.substring(0, content.indexOf(match)).split('\n');
        const lineNumber = lines.length;
        
        issues.push({
          pattern: pattern.toString(),
          match,
          line: lineNumber,
          severity: getSeverity(pattern)
        });
      });
    }
  });
  
  return issues;
}

function getSeverity(pattern) {
  const patternStr = pattern.toString();
  
  if (patternStr.includes('\\$[0-9]') || patternStr.includes('₹[0-9]')) {
    return 'CRITICAL';
  } else if (patternStr.includes('USD|INR') || patternStr.includes('toFixed')) {
    return 'HIGH';
  } else if (patternStr.includes('toLocaleString')) {
    return 'MEDIUM';
  } else {
    return 'LOW';
  }
}

function main() {
  const srcDir = path.join(__dirname, '..', 'src');
  const files = findFiles(srcDir);
  
  console.log('🔍 Scanning for hardcoded currency symbols...\n');
  
  let totalIssues = 0;
  const criticalIssues = [];
  const highIssues = [];
  const mediumIssues = [];
  const lowIssues = [];
  
  files.forEach(file => {
    const issues = checkFile(file);
    if (issues.length > 0) {
      const relativePath = path.relative(process.cwd(), file);
      console.log(`📁 ${relativePath}`);
      
      issues.forEach(issue => {
        console.log(`  Line ${issue.line}: ${issue.match} (${issue.severity})`);
        totalIssues++;
        
        switch (issue.severity) {
          case 'CRITICAL':
            criticalIssues.push({ file: relativePath, ...issue });
            break;
          case 'HIGH':
            highIssues.push({ file: relativePath, ...issue });
            break;
          case 'MEDIUM':
            mediumIssues.push({ file: relativePath, ...issue });
            break;
          case 'LOW':
            lowIssues.push({ file: relativePath, ...issue });
            break;
        }
      });
      console.log('');
    }
  });
  
  // Summary
  console.log('📊 SUMMARY');
  console.log('='.repeat(50));
  console.log(`Total files scanned: ${files.length}`);
  console.log(`Total issues found: ${totalIssues}`);
  console.log(`Critical issues: ${criticalIssues.length}`);
  console.log(`High priority issues: ${highIssues.length}`);
  console.log(`Medium priority issues: ${mediumIssues.length}`);
  console.log(`Low priority issues: ${lowIssues.length}`);
  
  if (criticalIssues.length > 0) {
    console.log('\n🚨 CRITICAL ISSUES (Must fix immediately):');
    criticalIssues.forEach(issue => {
      console.log(`  ${issue.file}:${issue.line} - ${issue.match}`);
    });
  }
  
  if (highIssues.length > 0) {
    console.log('\n⚠️  HIGH PRIORITY ISSUES:');
    highIssues.forEach(issue => {
      console.log(`  ${issue.file}:${issue.line} - ${issue.match}`);
    });
  }
  
  console.log('\n💡 Next steps:');
  console.log('1. Fix critical and high priority issues first');
  console.log('2. Use the currency formatter hooks instead of hardcoded symbols');
  console.log('3. Test currency switching after fixes');
  console.log('4. Run this script again to verify fixes');
  
  // Exit with error code if critical issues found
  if (criticalIssues.length > 0) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { findFiles, checkFile, getSeverity };
