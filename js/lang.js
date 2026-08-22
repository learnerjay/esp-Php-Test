const logger = console;
/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

const fs = require('fs');
const nodePath = require('path');
const PO = require('pofile');
const os = require('os');

/**
 * Builds language files from a PO file.
 */
class Lang
{
    constructor (language, poPath, espoPath, onlyModuleName) {
		logger.debug(`>>> Entering constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName})`);
        this.baseLanguage = 'en_US';
        this.language = language;
        this.poPath = poPath;
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): language → ${language}`);
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): this.baseLanguage → ${this.baseLanguage}`);

        this.ignoreList = [
            'Global.options.language',
        ];

		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): poPath → ${poPath}`);
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): this.language → ${this.language}`);
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): this.poPath → ${this.poPath}`);
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): this.ignoreList → ${this.ignoreList}`);
        this.espoPath = espoPath;

        if (this.espoPath.slice(-1) !== '/') {
            this.espoPath += '/';
			logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): espoPath → ${espoPath}`);
        }

		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): this.espoPath → ${this.espoPath}`);
        this.moduleList = ['Crm'];

		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): this.moduleList → ${this.moduleList}`);
        if (onlyModuleName) {
            this.moduleList = [onlyModuleName];
        }

        const dirNames = this.dirNames = {};
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): dirNames → ${dirNames}`);

        const coreDir = this.espoPath + 'application/Espo/Resources/i18n/' + this.baseLanguage + '/';
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): coreDir → ${coreDir}`);

        let dirs = [coreDir];
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): dirs → ${dirs}`);

        dirNames[coreDir] = 'application/Espo/Resources/i18n/' + this.language + '/';

        const installDir = this.espoPath + 'install/core/i18n/' + this.baseLanguage + '/';
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): installDir → ${installDir}`);

        dirs.push(installDir);
        dirNames[installDir] = 'install/core/i18n/' + this.language + '/';

        const templatesDir = this.espoPath + 'application/Espo/Core/Templates/i18n/' + this.baseLanguage + '/';
		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): templatesDir → ${templatesDir}`);

        dirs.push(templatesDir);
        dirNames[templatesDir] = 'application/Espo/Core/Templates/i18n/' + this.language + '/';

        if (onlyModuleName) {
            dirs = [];
        }

        this.moduleList.forEach(moduleName => {
            const path1 = this.espoPath + 'application/Espo/Modules/' + moduleName;
			logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): path1 → ${path1}`);
            const path2 = this.espoPath + 'custom/Espo/Modules/' + moduleName;
			logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): path2 → ${path2}`);

            const baseDir = fs.existsSync(path1) ? path1 : path2;
			logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): baseDir → ${baseDir}`);

            const dir = baseDir + '/Resources/i18n/' + this.baseLanguage + '/';
			logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): dir → ${dir}`);

            dirs.push(dir);

            dirNames[dir] = fs.existsSync(path1) ?
                'application/Espo/Modules/' + moduleName + '/Resources/i18n/' + this.language + '/' :
                'custom/Espo/Modules/' + moduleName + '/Resources/i18n/' + this.language + '/';
        });

        this.dirs = dirs;

		logger.debug(`constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName}): this.dirs → ${this.dirs}`);
        this.isWin = /^win/.test(os.platform());
		logger.debug(`<<< Exiting constructor(language=${language},poPath=${poPath},espoPath=${espoPath},onlyModuleName=${onlyModuleName})`);
    }

    escape (string) {
		logger.debug(`>>> Entering escape(string=${string})`);
		logger.debug(`<<< Exiting escape(string=${string})`);
        return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    }

    run () {
		logger.debug('>>> Entering run()');
        const translationData = {};
        const dirs = this.dirs;

        const isWin = this.isWin;
        const language = this.language;

        PO.load(this.poPath, (err, po) => {
            if (err) {
                throw new Error("Could not parse " + this.poPath + ".");
            }

            po.items.forEach(item => {
                if (!item.msgctxt) {
                    return;
                }

                //let key = item.msgctxt + '__' + item.msgid;
                const file = item.msgctxt.split('.')[0];
                const path = item.msgctxt.split('.').slice(1);

                const o = {
                    stringOriginal: item.msgid,
                    stringTranslated: item.msgstr[0],
                    context: item.msgctxt,
                    file: file,
                    path: path,
                };

                translationData[file] = translationData[file] || [];
                translationData[file].push(o);
            });

            dirs.forEach(path => {
                const resDirPath = this.dirNames[path];
                const resPath = this.espoPath + 'build/' + language + '/' + resDirPath;

                if (!fs.existsSync(resPath)) {
                    let d = '';

                    resPath.split('/').forEach(f =>{
                        if (!f) {
                            return;
                        }

                        if (isWin) {
                            d = nodePath.join(d, f);
                        } else {
                            d += '/' + f;
                        }

                        if (!fs.existsSync(d)) {
                            fs.mkdirSync(d);
                        }
                    });
                }

                const list = fs.readdirSync(path);

                list.forEach(fileName => {
                    const filePath = path + fileName;
                    const resFilePath = resPath + '/' + fileName;

                    let contents = fs.readFileSync(filePath, 'utf8');

                    const fileKey = fileName.split('.')[0];

                    const fileObject = JSON.parse(contents);
                    const targetFileObject = {};

                    if (!(fileKey in translationData)) {
                        return;
                    }

                    translationData[fileKey].forEach(item => {
                        let isArray = false;
                        let isMet = true;
                        let c = fileObject;
                        const path = item.path.slice(0);

                        if (
                            this.baseLanguage !== this.language &&
                            ~this.ignoreList.indexOf(fileKey + '.' + path.join('.'))
                        ) {
                            return;
                        }

                        for (const i in item.path) {
                            const key = item.path[i];

                            if (key in c) {
                                c = c[key];

                                if (Array.isArray(c)) {
                                    isArray = true;

                                    break;
                                }
                            } else {
                                isMet = false;
                            }
                        }

                        const pathList = [];

                        if (isMet) {
                            if (!isArray) {
                                isMet = false;

                                for (const k in c) {
                                    if (c[k] === item.stringOriginal) {
                                        const p = path.slice(0);

                                        p.push(k);

                                        pathList.push(p);
                                        isMet = true;
                                    }
                                }
                            } else {
                                pathList.push(path);
                            }
                        }

                        if (!isMet) {
                            return;
                        }

                        let targetValue = item.stringTranslated;

                        if (targetValue === '') {
                            return;
                        }
                        else {
                            if (item.stringOriginal === item.stringTranslated) {
                                return;
                            }
                        }

                        if (isArray) {
                            try {
                                targetValue = JSON.parse('[' + targetValue  + ']');
                            } catch (e) {
								logger.error('Exception in run():', e.message, e);
                                targetValue = null;
                            }
                        }
                        if (targetValue == null) {
                            return;
                        }

                        pathList.forEach(path => {
                            let c = targetFileObject;

                            path.forEach((pathKey, i) => {
                                if (i < path.length - 1) {
                                    c[pathKey] = c[pathKey] || {};
                                    c = c[pathKey];
                                } else {
                                    c[pathKey] = targetValue;
                                }
                            });
                        });
                    });

                    contents = JSON.stringify(targetFileObject, null, '  ');

                    if (fs.existsSync(resFilePath)) {
                        fs.unlinkSync(resFilePath);
                    }

                    fs.writeFileSync(resFilePath, contents);
                });
            });
        });
    }
}

module.exports = Lang;
