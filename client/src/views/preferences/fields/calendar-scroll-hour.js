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

import EnumIntFieldView from 'views/fields/enum-int';
import moment from 'moment';
const logger = console;

class PreferencesCalendarScrollHourView extends EnumIntFieldView {

    setupOptions() {
		logger.debug('>>> Entering setupOptions()');
        super.setupOptions();

        this.translatedOptions = {};
        this.translatedOptions[''] = this.translate('Default');
		logger.debug(`setupOptions(): this.translatedOptions → ${this.translatedOptions}`);

        const timeFormat = this.getDateTime().getTimeFormat();
		logger.debug(`setupOptions(): timeFormat → ${timeFormat}`);
        const today = this.getDateTime().getToday();
		logger.debug(`setupOptions(): today → ${today}`);

        this.params.options.forEach(item => {
            if (item === '') {
                return;
            }

            const itemString = today + ' ' + item.toString().padStart(2, '0') + ':00';
			logger.debug(`setupOptions(): itemString → ${itemString}`);

            this.translatedOptions[item] = moment.utc(itemString).format(timeFormat);
        });
		logger.debug('<<< Exiting setupOptions()');
    }
}

// noinspection JSUnusedGlobalSymbols
export default PreferencesCalendarScrollHourView;
