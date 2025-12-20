const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const PBI_JSON_PATH = path.resolve(__dirname, '../pbiviz.json');
const README_PATH = path.resolve(__dirname, '../README.md');
const DIST_DIR = path.resolve(__dirname, '../dist');

// Colors for console output
const colors = {
    reset: "\x1b[0m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    red: "\x1b[31m",
    blue: "\x1b[34m"
};

function log(message, color = colors.reset) {
    console.log(`${color}${message}${colors.reset}`);
}

function getCommitMessages() {
    try {
        const lastVersionCommit = execSync('git log -n 1 --pretty=format:%H -- pbiviz.json').toString().trim();
        let range = 'HEAD';
        if (lastVersionCommit) {
            range = `${lastVersionCommit}..HEAD`;
        }

        if (!lastVersionCommit) {
            range = 'HEAD~10..HEAD';
        }

        const logs = execSync(`git log ${range} --pretty=format:"%s"`).toString().split('\n').filter(Boolean);
        return logs;
    } catch (error) {
        log(`Warning: Could not fetch git history. Defaulting to empty changes. ${error.message}`, colors.yellow);
        return [];
    }
}

function determineVersionBump(commits) {
    let bump = 'build'; // Default to build (X.Y.Z.B)

    for (const msg of commits) {
        const lowerMsg = msg.toLowerCase();
        if (lowerMsg.includes('breaking change') || lowerMsg.includes('breaking:')) {
            return 'major';
        }
        if (lowerMsg.startsWith('feat:') || lowerMsg.startsWith('feature:')) {
            if (bump !== 'major') bump = 'minor';
        }
        if (lowerMsg.startsWith('fix:') || lowerMsg.startsWith('bug:') || lowerMsg.startsWith('patch:')) {
            if (bump !== 'major' && bump !== 'minor') bump = 'patch';
        }
    }
    return bump;
}

function incrementVersion(currentVersion, bumpType) {
    const parts = currentVersion.split('.').map(Number);
    while (parts.length < 4) parts.push(0);

    const [major, minor, patch, build] = parts;

    switch (bumpType) {
        case 'major':
            return `${major + 1}.0.0.0`;
        case 'minor':
            return `${major}.${minor + 1}.0.0`;
        case 'patch':
            return `${major}.${minor}.${patch + 1}.0`;
        case 'build':
        default:
            return `${major}.${minor}.${patch}.${build + 1}`;
    }
}

function generateChangelogEntry(version, commits) {
    const date = new Date().toISOString().split('T')[0];
    let entry = `## Version ${version} – ${date}\n`;

    const added = [];
    const fixed = [];
    const improved = [];
    const breaking = [];
    const notes = [];

    commits.forEach(msg => {
        const lower = msg.toLowerCase();
        if (lower.includes('breaking')) {
            breaking.push(msg.replace(/breaking:?/i, '').trim());
        } else if (lower.startsWith('feat')) {
            added.push(msg.replace(/feat(ure)?:?/i, '').trim());
        } else if (lower.startsWith('fix') || lower.startsWith('bug')) {
            fixed.push(msg.replace(/(fix|bug):?/i, '').trim());
        } else if (lower.startsWith('perf') || lower.startsWith('refactor') || lower.startsWith('style')) {
            improved.push(msg.replace(/(perf|refactor|style):?/i, '').trim());
        } else if (lower.startsWith('docs')) {
            notes.push(msg.replace(/docs:?/i, '').trim());
        } else {
            notes.push(msg);
        }
    });

    if (added.length) {
        entry += `### Added\n${added.map(m => `- ${m}`).join('\n')}\n\n`;
    }
    if (fixed.length) {
        entry += `### Fixed\n${fixed.map(m => `- ${m}`).join('\n')}\n\n`;
    }
    if (improved.length) {
        entry += `### Improved\n${improved.map(m => `- ${m}`).join('\n')}\n\n`;
    }
    if (breaking.length) {
        entry += `### Breaking Changes\n${breaking.map(m => `- ${m}`).join('\n')}\n\n`;
    }
    if (notes.length) {
        entry += `### Notes\n${notes.map(m => `- ${m}`).join('\n')}\n\n`;
    }

    if (!added.length && !fixed.length && !improved.length && !breaking.length && !notes.length) {
        entry += `### Notes\n- Automated build release.\n\n`;
    }

    return entry;
}

function updateReadme(changelogEntry) {
    let content = fs.readFileSync(README_PATH, 'utf8');

    const historyHeader = '## Version History';

    if (!content.includes(historyHeader)) {
        if (content.includes('## Future Roadmap')) {
            content = content.replace('## Future Roadmap', `${historyHeader}\n\n${changelogEntry}\n\n## Future Roadmap`);
        } else if (content.includes('## Roadmap')) {
            content = content.replace('## Roadmap', `${historyHeader}\n\n${changelogEntry}\n\n## Roadmap`);
        } else {
            content += `\n\n${historyHeader}\n\n${changelogEntry}`;
        }
    } else {
        content = content.replace(historyHeader, `${historyHeader}\n\n${changelogEntry}`);
    }

    fs.writeFileSync(README_PATH, content);
    log(`Updated README.md with new changelog entry.`, colors.green);
}

function main() {
    const isDryRun = process.argv.includes('--dry-run');
    log("Starting Automated Release Process...", colors.blue);
    if (isDryRun) log("DRY RUN MODE: No files will be modified.", colors.yellow);

    // 1. Analyze changes
    const commits = getCommitMessages();
    log(`Found ${commits.length} commits since last version change.`, colors.blue);

    // 2. Determine Version
    const pbiviz = JSON.parse(fs.readFileSync(PBI_JSON_PATH, 'utf8'));
    const currentVersion = pbiviz.visual.version;
    const bumpType = determineVersionBump(commits);
    const newVersion = incrementVersion(currentVersion, bumpType);

    log(`Current Version: ${currentVersion}`, colors.yellow);
    log(`Bump Type: ${bumpType}`, colors.yellow);
    log(`New Version: ${newVersion}`, colors.green);

    // 3. Update pbiviz.json
    if (!isDryRun) {
        pbiviz.visual.version = newVersion;
        if (pbiviz.version) pbiviz.version = newVersion;
        fs.writeFileSync(PBI_JSON_PATH, JSON.stringify(pbiviz, null, 4));
        log(`Updated pbiviz.json version.`, colors.green);

        // 3.1 Update package.json
        const pkgPath = path.resolve(__dirname, '../package.json');
        if (fs.existsSync(pkgPath)) {
            const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
            pkg.version = newVersion;
            fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
            log(`Updated package.json version.`, colors.green);
        }
    } else {
        log(`[Dry Run] Would update pbiviz.json to version ${newVersion}`, colors.yellow);
        log(`[Dry Run] Would update package.json to version ${newVersion}`, colors.yellow);
    }

    // 4. Generate Changelog & Update README
    const changelogEntry = generateChangelogEntry(newVersion, commits);
    if (!isDryRun) {
        updateReadme(changelogEntry);
    } else {
        log(`[Dry Run] Would update README.md with:\n${changelogEntry}`, colors.yellow);
    }

    // 5. Compile & Package
    log(`Running npm run package...`, colors.blue);
    if (!isDryRun) {
        try {
            execSync('npm run package', { stdio: 'inherit' });
        } catch (e) {
            log(`Packaging failed: ${e.message}`, colors.red);
            process.exit(1);
        }
    } else {
        log(`[Dry Run] Would run 'npm run package'`, colors.yellow);
    }

    // 6. Rename Artifact
    if (!isDryRun) {
        const safeName = pbiviz.visual.guid || 'visual';
        const files = fs.readdirSync(DIST_DIR).filter(f => f.endsWith('.pbiviz'));

        if (files.length > 0) {
            // Find the file that was just created (or just take the first one found for now)
            // In a real scenario, we might want to check timestamps or clean dist first.
            const originalFile = files[0];
            const newFileName = `${safeName}.${newVersion}.pbiviz`;
            const oldPath = path.join(DIST_DIR, originalFile);
            const newPath = path.join(DIST_DIR, newFileName);

            if (originalFile !== newFileName) {
                fs.renameSync(oldPath, newPath);
                log(`Renamed artifact to: ${newFileName}`, colors.green);
            } else {
                log(`Artifact already named correctly: ${newFileName}`, colors.green);
            }
        } else {
            log(`Error: No .pbiviz file found in dist/`, colors.red);
        }
    } else {
        log(`[Dry Run] Would rename artifact in dist/ to wasd_m2c_dwh_DatePicker.${newVersion}.pbiviz`, colors.yellow);
    }

    log("Release process completed successfully!", colors.green);
}

main();
