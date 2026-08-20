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

export default class extends EnumFieldView {

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.validations.push(() => this.validateExisting());
		logger.debug('<<< Exiting setup()');
    }

    setupOptions() {
		logger.debug('>>> Entering setupOptions()');
        this.params.options = Espo.Utils.clone(this.getConfig().get('currencyList') || []);
		logger.debug('<<< Exiting setupOptions()');
    }

    validateExisting() {
		logger.debug('>>> Entering validateExisting()');
        /** @type {string[]} */
        const currencyList = this.model.get('currencyList');
		logger.debug(`validateExisting(): currencyList → ${currencyList}`);

        if (!currencyList) {
            return false;
        }

        const value = this.model.get(this.name);
		logger.debug(`validateExisting(): value → ${value}`);

        if (currencyList.includes(value)) {
            return false;
        }

        const msg = this.translate('fieldInvalid', 'messages').replace('{field}', this.getLabelText());
		logger.debug(`validateExisting(): msg → ${msg}`);

        this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateExisting()');
        return true;
    }
}
