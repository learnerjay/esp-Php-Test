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

import LinkMultiple from 'views/admin/dynamic-logic/conditions/field-types/link-multiple';
const logger = console;

export default class extends LinkMultiple {

    translateLeftString() {
		logger.info('>>> Entering translateLeftString()');
		logger.info('<<< Exiting translateLeftString()');
        return '$' + this.translate('User', 'scopeNames') + '.' + super.translateLeftString();
    }

    fetch() {
		logger.info('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch_37 = Date.now();
		logger.debug(`fetch(): data → ${data}`);
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_37} ms`);
        data.attribute = '$user.teamsIds';

		logger.info('<<< Exiting fetch()');
        return data;
    }
}
