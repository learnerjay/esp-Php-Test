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

import EnumFieldView from 'views/fields/enum';
const logger = console;

class EnumIntFieldView extends EnumFieldView {

    type = 'enumInt'

    listTemplate = 'fields/enum/list'
    detailTemplate = 'fields/enum/detail'
    editTemplate = 'fields/enum/edit'
    searchTemplate = 'fields/enum/search'

    validations = []

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.setupNumericTranslatedOptionsFallback();
		logger.info('<<< Exiting setup()');
    }

    /**
     * @private
     */
    setupNumericTranslatedOptionsFallback() {
		logger.info('>>> Entering setupNumericTranslatedOptionsFallback()');
        if (this.translatedOptions !== null) {
            return;
        }

        this.translatedOptions = {};

		logger.debug(`setupNumericTranslatedOptionsFallback(): this.translatedOptions → ${this.translatedOptions}`);
        (this.params.options || []).forEach(value => {
            if (
                value == null ||
                value === ''
            ) {
                return;
            }

            const valueStr = String(value);
			logger.debug(`setupNumericTranslatedOptionsFallback(): valueStr → ${valueStr}`);

            this.translatedOptions[valueStr] = valueStr;
        });
		logger.info('<<< Exiting setupNumericTranslatedOptionsFallback()');
    }

    fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_72 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_72} ms`);
        const raw = this.$element.val();

        if (raw === '') {
			logger.debug(`fetch(): raw → ${raw}`);
            return {[this.name]: null};
        }

        const value = parseInt(raw);
		logger.debug(`fetch(): value → ${value}`);
        const data = {};
		logger.debug(`fetch(): data → ${data}`);

        data[this.name] = value;

		logger.info('<<< Exiting fetch()');
        return data;
    }

    parseItemForSearch(item) {
		logger.info(`>>> Entering parseItemForSearch(item=${item})`);
		logger.info(`<<< Exiting parseItemForSearch(item=${item})`);
        return parseInt(item);
    }
}

export default EnumIntFieldView;
