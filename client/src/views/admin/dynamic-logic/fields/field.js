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

import MultiEnumFieldView from 'views/fields/multi-enum';
import MultiSelect from 'ui/multi-select';
const logger = console;

export default class extends MultiEnumFieldView {

    getFieldList() {
		logger.debug('>>> Entering getFieldList()');
        /** @type {Record<string, Record>} */
        const fields = this.getMetadata().get(`entityDefs.${this.options.scope}.fields`);
		logger.debug(`getFieldList(): fields → ${fields}`);

        const filterList = Object.keys(fields).filter(field => {
            const fieldType = fields[field].type || null;

            if (
                fields[field].disabled ||
                fields[field].utility
            ) {
                return;
            }

            if (!fieldType) {
                return;
            }

            if (!this.getMetadata().get(['clientDefs', 'DynamicLogic', 'fieldTypes', fieldType])) {
                return;
            }

		logger.debug(`getFieldList(): filterList → ${filterList}`);
            return true;
        });

        filterList.push('id');

        filterList.sort((v1, v2) => {
            return this.translate(v1, 'fields', this.options.scope)
                .localeCompare(this.translate(v2, 'fields', this.options.scope));
        });

		logger.debug('<<< Exiting getFieldList()');
        return filterList;
    }

    setupTranslatedOptions() {
		logger.debug('>>> Entering setupTranslatedOptions()');
        this.translatedOptions = {};

        this.params.options.forEach(item => {
			logger.debug(`setupTranslatedOptions(): this.translatedOptions → ${this.translatedOptions}`);
            this.translatedOptions[item] = this.translate(item, 'fields', this.options.scope);
        });
		logger.debug('<<< Exiting setupTranslatedOptions()');
    }

    setupOptions() {
		logger.debug('>>> Entering setupOptions()');
        super.setupOptions();

        this.params.options = this.getFieldList();
        this.setupTranslatedOptions();
		logger.debug('<<< Exiting setupOptions()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.$element) {
            MultiSelect.focus(this.$element);
			logger.debug('<<< Exiting afterRender()');
        }
    }
}
