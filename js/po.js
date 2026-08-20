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

/**
* Builds a PO file for a specific language or all languages.
*/
class PO
{
    constructor (espoPath, language, onlyModuleName) {
		logger.debug(`>>> Entering constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName})`);
        this.espoPath = espoPath;
        this.onlyModuleName = onlyModuleName;

		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): onlyModuleName → ${onlyModuleName}`);
		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.onlyModuleName → ${this.onlyModuleName}`);
        this.espoPath = espoPath;
		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.espoPath → ${this.espoPath}`);
        if (this.espoPath.substr(-1) !== '/') {
            this.espoPath += '/';
        }

		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): espoPath → ${espoPath}`);
        this.moduleList = ['Crm'];

		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.moduleList → ${this.moduleList}`);
        if (onlyModuleName) {
            this.moduleList = [onlyModuleName];
        }

        this.baseLanguage = 'en_US';
        this.language = language || this.baseLanguage;

		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.baseLanguage → ${this.baseLanguage}`);
		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): language → ${language}`);
        this.outputFileName = 'espocrm-' + this.language;

        if (onlyModuleName) {
			logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.language → ${this.language}`);
            this.outputFileName += '-' + onlyModuleName;
        }

		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.outputFileName → ${this.outputFileName}`);
        this.outputFileName += '.po';

        let dirs = [
            this.espoPath + 'application/Espo/Resources/i18n/',
            this.espoPath + 'install/core/i18n/',
            this.espoPath + 'application/Espo/Core/Templates/i18n/'
        ];

		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): dirs → ${dirs}`);
        if (onlyModuleName) {
            dirs = [];
        }

        this.moduleList.forEach(moduleName => {
            let path1 = this.espoPath + 'application/Espo/Modules/' + moduleName;
			logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): path1 → ${path1}`);
            let path2 = this.espoPath + 'custom/Espo/Modules/' + moduleName;
			logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): path2 → ${path2}`);

            let dir = fs.existsSync(path1) ? path1 : path2;
			logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): dir → ${dir}`);

            dirs.push(dir + '/Resources/i18n/');
        });

        this.dirs = dirs;

		logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.dirs → ${this.dirs}`);
        this.poContentHeader = 'msgid ""\n' +
            'msgstr ""\n' +
            '"Project-Id-Version: \\n"\n' +
            '"POT-Creation-Date: \\n"\n' +
            '"PO-Revision-Date: \\n"\n' +
            '"Last-Translator: \\n"\n' +
            '"MIME-Version: 1.0\\n"\n' +
            '"Content-Type: text/plain; charset=UTF-8\\n"\n' +
            '"Content-Transfer-Encoding: 8bit\\n"\n' +
            '"Language: ' + this.language + '\\n"\n\n';
			logger.debug(`constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName}): this.poContentHeader → ${this.poContentHeader}`);
			logger.debug(`<<< Exiting constructor(espoPath=${espoPath},language=${language},onlyModuleName=${onlyModuleName})`);
    }

    runAll () {
		logger.debug('>>> Entering runAll()');
        let pathToLanguage = this.espoPath + '/application/Espo/Resources/i18n/';

		logger.debug(`runAll(): pathToLanguage → ${pathToLanguage}`);
        let languageList = [];

        fs.readdirSync(pathToLanguage).forEach(dir => {
            if (dir.indexOf('_') === 2) {
                languageList.push(dir);
            }
        });

        languageList.forEach(language => {
            let po = new PO(this.espoPath, language, this.onlyModuleName);
			logger.debug(`runAll(): po → ${po}`);

            po.run();
        });
		logger.debug('<<< Exiting runAll()');
    }

    run () {
		logger.debug('>>> Entering run()');
        let dirs = this.dirs;
        let messageData = {};
        let targetMessageData = {}

        let poContents = this.poContentHeader;

        dirs.forEach(path => {
            let dirPath = this.getDirPath(path, this.baseLanguage);
			logger.debug(`run(): dirPath → ${dirPath}`);

            let list = fs.readdirSync(dirPath);
			logger.debug(`run(): list → ${list}`);

            list.forEach(fileName => {
                let filePath = this.getDirPath(path, this.baseLanguage) + fileName;

                this.populateMessageDataFromFile(filePath, messageData);

                if (this.language !== this.baseLanguage) {
                    let langFilePath = this.getDirPath(path, this.language) + fileName;

                    this.populateMessageDataFromFile(langFilePath, targetMessageData);
                }
            });
        });


        if (this.language === this.baseLanguage) {
            targetMessageData = messageData;
        }

        for (let key in messageData) {
            poContents += 'msgctxt "' + messageData[key].context + '"\n';
            poContents += 'msgid "' + messageData[key].value + '"\n';

            let translatedValue = (targetMessageData[key] || {}).value || "";
			logger.debug(`run(): translatedValue → ${translatedValue}`);

            poContents += 'msgstr "' + translatedValue + '"\n\n';
        }

        let resFilePath = this.espoPath + 'build/' + this.outputFileName;
		logger.debug(`run(): resFilePath → ${resFilePath}`);

        if (fs.existsSync(resFilePath)) {
            fs.unlinkSync(resFilePath);
        }

        fs.writeFileSync(resFilePath, poContents);
		logger.debug('<<< Exiting run()');
    }

    populateMessageDataFromFile (filePath, messageData) {
		logger.debug(`>>> Entering populateMessageDataFromFile(filePath=${filePath},messageData=${messageData})`);
        if (!fs.existsSync(filePath)) {
			logger.debug(`<<< Exiting populateMessageDataFromFile(filePath=${filePath},messageData=${messageData})`);
            return messageData;
        }

        let data = fs.readFileSync(filePath, 'utf8');

        data = JSON.parse(data);
		logger.debug(`populateMessageDataFromFile(filePath=${filePath},messageData=${messageData}): data → ${data}`);

        let fileName = filePath.split('\/').slice(-1).pop().split('.')[0];
		logger.debug(`populateMessageDataFromFile(filePath=${filePath},messageData=${messageData}): fileName → ${fileName}`);

        this.populateMessageData(fileName, data, '', messageData);
    }

    getDirPath (path, language) {
		logger.debug(`>>> Entering getDirPath(path=${path},language=${language})`);
		logger.debug(`<<< Exiting getDirPath(path=${path},language=${language})`);
        return path + language + '/';
    }

    populateMessageData (fileName, dataObject, prefix, messageData) {
		logger.debug(`>>> Entering populateMessageData(fileName=${fileName},dataObject=${dataObject},prefix=${prefix},messageData=${messageData})`);
        prefix = prefix || '';

		logger.debug(`populateMessageData(fileName=${fileName},dataObject=${dataObject},prefix=${prefix},messageData=${messageData}): prefix → ${prefix}`);
        for (let index in dataObject) {
            if (dataObject[index] === null || dataObject[index] === "") {
                continue;
            }

            if (typeof dataObject[index] === 'object' && !Array.isArray(dataObject[index])) {
                let nextPrefix = prefix + (prefix ? '.' : '') + index;
				logger.debug(`populateMessageData(fileName=${fileName},dataObject=${dataObject},prefix=${prefix},messageData=${messageData}): nextPrefix → ${nextPrefix}`);

                this.populateMessageData(fileName, dataObject[index], nextPrefix, messageData);

                continue;
            }

            let path = fileName + '.' + prefix;
            let key = path + '.' + index;
			logger.warn(`populateMessageData(fileName=${fileName},dataObject=${dataObject},prefix=${prefix},messageData=${messageData}): key → ${key}`);
            let value = dataObject[index];
			logger.debug(`populateMessageData(fileName=${fileName},dataObject=${dataObject},prefix=${prefix},messageData=${messageData}): value → ${value}`);

            if (Array.isArray(value)) {
                value = '"' + value.join('", "') + '"';
                path = path + '.' + index;
            }

			logger.debug(`populateMessageData(fileName=${fileName},dataObject=${dataObject},prefix=${prefix},messageData=${messageData}): path → ${path}`);
            messageData[key] = {
                context: path,
                value: this.fixString(value)
            };
        }
    }

    replaceAll (string, find, replace) {
		logger.debug(`>>> Entering replaceAll(string=${string},find=${find},replace=${replace})`);
        let escapedRegExp = find.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, "\\$1");

		logger.debug(`replaceAll(string=${string},find=${find},replace=${replace}): escapedRegExp → ${escapedRegExp}`);
		logger.debug(`<<< Exiting replaceAll(string=${string},find=${find},replace=${replace})`);
        return string.replace(new RegExp(escapedRegExp, 'g'), replace);
    }

    fixString (savedString) {
		logger.debug(`>>> Entering fixString(savedString=${savedString})`);
        savedString = this.replaceAll(savedString, "\\", '\\\\');
        savedString = this.replaceAll(savedString, '"', '\\"');
        savedString = this.replaceAll(savedString, "\n", '\\n');
        savedString = this.replaceAll(savedString, "\t", '\\t');

		logger.debug(`fixString(savedString=${savedString}): savedString → ${savedString}`);
		logger.debug(`<<< Exiting fixString(savedString=${savedString})`);
        return savedString;
    }
}

module.exports = PO;
