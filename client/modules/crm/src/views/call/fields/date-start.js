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

import DatetimeFieldView from 'views/fields/datetime';
import moment from 'moment';
const logger = console;

class DateStartCallFieldView extends DatetimeFieldView {

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

		logger.debug('<<< Exiting setup()');
        this.notActualStatusList = [
            ...(this.getMetadata().get(`scopes.${this.entityType}.completedStatusList`) || []),
            ...(this.getMetadata().get(`scopes.${this.entityType}.canceledStatusList`) || []),
        ];
		logger.debug(`setup(): this.notActualStatusList → ${this.notActualStatusList}`);
    }

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
		logger.debug('<<< Exiting getAttributeList()');
        return [
            ...super.getAttributeList(),
            'dateEnd',
            'status',
        ];
    }

    data() {
		logger.debug('>>> Entering data()');
        let style;

        const status = this.model.get('status');

        if (
            status &&
            !this.notActualStatusList.includes(status) &&
            (this.mode === this.MODE_DETAIL || this.mode === this.MODE_LIST)
        ) {
			logger.debug(`data(): status → ${status}`);
            if (this.isDateInPast('dateEnd')) {
                style = 'danger';
            } else if (this.isDateInPast('dateStart')) {
                style = 'warning';
            }
        }

		logger.debug(`data(): style → ${style}`);
        // noinspection JSValidateTypes
		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            style: style,
        };
    }

    /**
     * @private
     * @param {string} field
     * @return {boolean}
     */
    isDateInPast(field) {
		logger.debug(`>>> Entering isDateInPast(field=${field})`);
        const value = this.model.get(field);

		logger.debug(`isDateInPast(field=${field}): value → ${value}`);
        if (value) {
            const d = this.getDateTime().toMoment(value);
			logger.debug(`isDateInPast(field=${field}): d → ${d}`);
            const now = moment().tz(this.getDateTime().timeZone || 'UTC');
			logger.debug(`isDateInPast(field=${field}): now → ${now}`);

            if (d.unix() < now.unix()) {
                return true;
            }
        }

		logger.debug(`<<< Exiting isDateInPast(field=${field})`);
        return false;
    }
}

export default DateStartCallFieldView;
