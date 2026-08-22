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

import View from 'view';
const logger = console;

class MessageStreamView extends View {

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return this.dataForTemplate;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        let template = this.options.messageTemplate;
        const data = Espo.Utils.clone(this.options.messageData || {});
		logger.debug(`setup(): template → ${template}`);

        this.dataForTemplate = {};

        for (let key in data) {
			logger.debug(`setup(): this.dataForTemplate → ${this.dataForTemplate}`);
            const value = data[key] || '';
			logger.debug(`setup(): value → ${value}`);

            if (key.indexOf('html:') === 0) {
                key = key.substring(5);
                this.dataForTemplate[key] = value;
                template = template.replace('{' + key + '}', '{{{' + key + '}}}');

                continue;
            }

            if (value instanceof jQuery) {
                this.dataForTemplate[key] = value.get(0).outerHTML;
                template = template.replace('{' + key + '}', '{{{' + key + '}}}');

                continue;
            }

            if (value instanceof Element) {
                this.dataForTemplate[key] = value.outerHTML;
                template = template.replace('{' + key + '}', '{{{' + key + '}}}');

                continue;
            }

            if (!value.indexOf) {
                continue;
            }

            if (value.indexOf('field:') === 0) {
                const field = value.substring(6);
				logger.debug(`setup(): field → ${field}`);
                this.createField(key, field);

                const keyEscaped = this.getHelper().escapeString(key);

                template = template.replace(
                    '{' + key + '}',
                    `<span data-key="${keyEscaped}">\{\{\{${key}\}\}\}</span>`
                );

				logger.debug(`setup(): keyEscaped → ${keyEscaped}`);
                continue;
            }

            this.dataForTemplate[key] = value;
            template = template.replace(`{${key}}`, `{{${key}}}`);
        }

        this.templateContent = template;
		logger.debug(`setup(): this.templateContent → ${this.templateContent}`);
    }

    createField(key, name, type, params) {
		logger.debug(`>>> Entering createField(key=${key},name=${name},type=${type},params=${params})`);
        type = type || this.model.getFieldType(name) || 'base';

        this.createView(key, this.getFieldManager().getViewName(type), {
            model: this.model,
            defs: {
                name: name,
                params: params || {}
            },
            mode: 'detail',
            readOnly: true,
            selector: `[data-key="${key}"]`,
        });
		logger.debug(`<<< Exiting createField(key=${key},name=${name},type=${type},params=${params})`);
    }
}

export default MessageStreamView;
