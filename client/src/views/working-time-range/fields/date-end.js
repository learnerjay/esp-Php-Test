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

import DateFieldView from 'views/fields/date';
import moment from 'moment';
const logger = console;

export default class extends DateFieldView {

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.validations.push(() => this.validateAfterOrSame());
		logger.debug('<<< Exiting setup()');
    }

    validateAfterOrSame() {
		logger.debug('>>> Entering validateAfterOrSame()');
        const field = 'dateStart';

		logger.debug(`validateAfterOrSame(): field → ${field}`);
        const value = this.model.get(this.name);
		logger.debug(`validateAfterOrSame(): value → ${value}`);
        const otherValue = this.model.get(field);
		logger.debug(`validateAfterOrSame(): otherValue → ${otherValue}`);

        if (value && otherValue) {
            if (moment(value).unix() < moment(otherValue).unix()) {
                const msg = this.translate('fieldShouldAfter', 'messages')
                    .replace('{field}', this.getLabelText())
                    .replace('{otherField}', this.translate(field, 'fields', this.model.entityType));

				logger.debug(`validateAfterOrSame(): msg → ${msg}`);
                this.showValidationMessage(msg);

                return true;
            }
        }

		logger.debug('<<< Exiting validateAfterOrSame()');
        return false;
    }
}
