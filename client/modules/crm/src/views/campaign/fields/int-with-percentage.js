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

import IntFieldView from 'views/fields/int';
const logger = console;

// noinspection JSUnusedGlobalSymbols
export default class extends IntFieldView {

    setup() {
		logger.debug('>>> Entering setup()');
        this.percentageField = this.name.substr(0, this.name.length - 5) + 'Percentage';

        super.setup();
		logger.debug('<<< Exiting setup()');
    }

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
        const list = super.getAttributeList();

		logger.debug(`getAttributeList(): list → ${list}`);
        if (this.model.hasField(this.percentageField)) {
            list.push(this.percentageField);
        }

		logger.debug('<<< Exiting getAttributeList()');
        return list;
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        const percentageFieldName = this.percentageField;

        let value = this.model.get(this.name);
		logger.debug(`getValueForDisplay(): value → ${value}`);
        const percentageValue = this.model.get(percentageFieldName);

        if (
            percentageValue != null &&
            percentageValue
        ) {
			logger.debug(`getValueForDisplay(): percentageValue → ${percentageValue}`);
            value += ' ' + '(' + this.model.get(percentageFieldName) + '%)';
        }

		logger.debug('<<< Exiting getValueForDisplay()');
        return value;
    }
}
