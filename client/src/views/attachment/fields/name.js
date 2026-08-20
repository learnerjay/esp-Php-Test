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

import VarcharFieldView from 'views/fields/varchar';
const logger = console;

export default class extends VarcharFieldView {

    detailTemplate = 'attachment/fields/name/detail'

    data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        let url = this.getBasePath() + '?entryPoint=download&id=' + this.model.id;
		logger.debug(`data(): url → ${url}`);

        if (this.getUser().get('portalId')) {
            url += '&portalId=' + this.getUser().get('portalId');
			logger.debug(`data(): data.url → ${data.url}`);
			logger.debug('<<< Exiting data()');
        }

        data.url = url;

        return data;
    }
}
