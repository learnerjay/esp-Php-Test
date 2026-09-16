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

import DatetimeOptionalFieldView from 'views/fields/datetime-optional';
import moment from 'moment';
const logger = console;

class DateStartMeetingFieldView extends DatetimeOptionalFieldView {

    emptyTimeInInlineEditDisabled = true

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.noneOption = this.translate('All-Day', 'labels', 'Meeting');

		logger.info('<<< Exiting setup()');
        this.notActualStatusList = [
            ...(this.getMetadata().get(`scopes.${this.entityType}.completedStatusList`) || []),
            ...(this.getMetadata().get(`scopes.${this.entityType}.canceledStatusList`) || []),
        ];
		logger.debug(`setup(): this.notActualStatusList → ${this.notActualStatusList}`);
    }

    getAttributeList() {
		logger.info('>>> Entering getAttributeList()');
		logger.info('<<< Exiting getAttributeList()');
        return [
            ...super.getAttributeList(),
            'dateEnd',
            'dateEndDate',
            'status',
        ];
    }

    data() {
		logger.info('>>> Entering data()');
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
            } else if (this.isDateInPast('dateStart', true)) {
                style = 'warning';
            }
        }

		logger.debug(`data(): style → ${style}`);
        // noinspection JSValidateTypes
		logger.info('<<< Exiting data()');
        return {
            ...super.data(),
            style: style,
        };
    }

    /**
     * @private
     * @param {string} field
     * @param {boolean} [isFrom]
     * @return {boolean}
     */
    isDateInPast(field, isFrom) {
		logger.info(`>>> Entering isDateInPast(field=${field},isFrom=${isFrom})`);
        if (this.isDate()) {
            const value = this.model.get(field + 'Date');

            if (value) {
                const timeValue = isFrom ? value + ' 00:00' : value + ' 23:59';
				logger.debug(`isDateInPast(field=${field},isFrom=${isFrom}): timeValue → ${timeValue}`);

                const d = moment.tz(timeValue, this.getDateTime().getTimeZone());
                const now = this.getDateTime().getNowMoment();

                if (d.unix() < now.unix()) {
                    return true;
                }
            }

            return false;
        }

        const value = this.model.get(field);
		logger.debug(`isDateInPast(field=${field},isFrom=${isFrom}): value → ${value}`);

        if (value) {
            const d = this.getDateTime().toMoment(value);
			logger.debug(`isDateInPast(field=${field},isFrom=${isFrom}): d → ${d}`);
            const now = moment().tz(this.getDateTime().timeZone || 'UTC');
			logger.debug(`isDateInPast(field=${field},isFrom=${isFrom}): now → ${now}`);

            if (d.unix() < now.unix()) {
                return true;
            }
        }

		logger.info(`<<< Exiting isDateInPast(field=${field},isFrom=${isFrom})`);
        return false;
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        super.afterRender();

        if (this.isEditMode()) {
            this.controlTimePartVisibility();
			logger.info('<<< Exiting afterRender()');
        }
    }

    fetch() {
		logger.info('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch_126 = Date.now();
        if (data[this.nameDate]) {
            data.isAllDay = true;
        } else {
            data.isAllDay = false;
        }

		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_126} ms`);
		logger.info('<<< Exiting fetch()');
        return data;
    }

    controlTimePartVisibility() {
		logger.info('>>> Entering controlTimePartVisibility()');
        if (!this.isEditMode()) {
            return;
        }

        if (!this.isInlineEditMode()) {
            return;
        }

        if (this.model.get('isAllDay')) {
            this.$time.addClass('hidden');
            this.$el.find('.time-picker-btn').addClass('hidden');
        } else {
            this.$time.removeClass('hidden');
            this.$el.find('.time-picker-btn').removeClass('hidden');
        }
		logger.info('<<< Exiting controlTimePartVisibility()');
    }
}

export default DateStartMeetingFieldView;
