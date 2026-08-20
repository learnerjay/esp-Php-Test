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

import RecordController from 'controllers/record';
import Preferences from 'models/preferences';
const logger = console;

class PreferencesController extends RecordController {

    defaultAction = 'own'

    getModel(callback, context) {
		logger.debug(`>>> Entering getModel(callback=${callback},context=${context})`);
        const model = new Preferences({}, {
            defs: this.getMetadata().get('entityDefs.Preferences') || {},
        });

		logger.debug(`getModel(callback=${callback},context=${context}): model → ${model}`);
        model.setSettings(this.getConfig());

        if (callback) {
            callback.call(this, model);
        }

        return new Promise(resolve => {
            resolve(model);
        });
		logger.debug(`<<< Exiting getModel(callback=${callback},context=${context})`);
    }

    checkAccess(action) {
		logger.debug(`>>> Entering checkAccess(action=${action})`);
		logger.debug(`<<< Exiting checkAccess(action=${action})`);
        return true;
    }

    // noinspection JSUnusedGlobalSymbols
    actionOwn() {
		logger.debug('>>> Entering actionOwn()');
        this.actionEdit({id: this.getUser().id});
		logger.debug('<<< Exiting actionOwn()');
    }

    actionList(options) {}
}

export default PreferencesController;
