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

import Acl from 'acl';
const logger = console;

class MassEmailAcl extends Acl {

    checkScope(data, action, precise, entityAccessData) {
		logger.info(`>>> Entering checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData})`);
        if (action === 'create') {
            return super.checkScope(data, 'edit', precise, entityAccessData);
        }

		logger.info(`<<< Exiting checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData})`);
        return super.checkScope(data, action, precise, entityAccessData);
    }

    checkIsOwner(model) {
		logger.info(`>>> Entering checkIsOwner(model=${model})`);
        if (model.has('campaignId')) {
            return true;
        }

		logger.info(`<<< Exiting checkIsOwner(model=${model})`);
        return super.checkIsOwner(model);
    }

    checkInTeam(model) {
		logger.info(`>>> Entering checkInTeam(model=${model})`);
        if (model.has('campaignId')) {
            return true;
        }

		logger.info(`<<< Exiting checkInTeam(model=${model})`);
        return super.checkInTeam(model);
    }
}

export default MassEmailAcl;
