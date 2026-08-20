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

class MeetingAcl extends Acl {

    // noinspection JSUnusedGlobalSymbols
    checkModelRead(model, data, precise) {
		logger.debug(`>>> Entering checkModelRead(model=${model},data=${data},precise=${precise})`);
		logger.debug(`<<< Exiting checkModelRead(model=${model},data=${data},precise=${precise})`);
        return this._checkModelCustom('read', model, data, precise);
    }

    // noinspection JSUnusedGlobalSymbols
    checkModelStream(model, data, precise) {
		logger.debug(`>>> Entering checkModelStream(model=${model},data=${data},precise=${precise})`);
		logger.debug(`<<< Exiting checkModelStream(model=${model},data=${data},precise=${precise})`);
        return this._checkModelCustom('stream', model, data, precise);
    }

    _checkModelCustom(action, model, data, precise) {
		logger.debug(`>>> Entering _checkModelCustom(action=${action},model=${model},data=${data},precise=${precise})`);
        let result = this.checkModel(model, data, action, precise);

		logger.debug(`_checkModelCustom(action=${action},model=${model},data=${data},precise=${precise}): result → ${result}`);
        if (result) {
            return true;
        }

        if (data === false) {
            return false;
        }

        let d = data || {};

        if (d[action] === 'no') {
            return false;
        }

        if (model.has('usersIds')) {
            if (~(model.get('usersIds') || []).indexOf(this.getUser().id)) {
                return true;
            }
        }
        else if (precise) {
		logger.debug(`<<< Exiting _checkModelCustom(action=${action},model=${model},data=${data},precise=${precise})`);
            return null;
        }

        return result;
    }
}

export default MeetingAcl;

