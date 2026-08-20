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

/** @module models/user */

import Model from 'model';
const logger = console;

/**
 * A user.
 */
class User extends Model {

    name = 'User'
    entityType = 'User'
    urlRoot = 'User'

    /**
     * Is admin.
     *
     * @returns {boolean}
     */
    isAdmin() {
		logger.debug('>>> Entering isAdmin()');
		logger.debug('<<< Exiting isAdmin()');
        return this.get('type') === 'admin' || this.isSuperAdmin();
    }

    /**
     * Is portal.
     *
     * @returns {boolean}
     */
    isPortal() {
		logger.debug('>>> Entering isPortal()');
		logger.debug('<<< Exiting isPortal()');
        return this.get('type') === 'portal';
    }

    /**
     * Is API.
     *
     * @returns {boolean}
     */
    isApi() {
		logger.debug('>>> Entering isApi()');
		logger.debug('<<< Exiting isApi()');
        return this.get('type') === 'api';
    }

    /**
     * Is regular.
     *
     * @returns {boolean}
     */
    isRegular() {
		logger.debug('>>> Entering isRegular()');
		logger.debug('<<< Exiting isRegular()');
        return this.get('type') === 'regular';
    }

    /**
     * Is system.
     *
     * @returns {boolean}
     */
    isSystem() {
		logger.debug('>>> Entering isSystem()');
		logger.debug('<<< Exiting isSystem()');
        return this.get('type') === 'system';
    }

    /**
     * Is super-admin.
     *
     * @returns {boolean}
     */
    isSuperAdmin() {
		logger.debug('>>> Entering isSuperAdmin()');
		logger.debug('<<< Exiting isSuperAdmin()');
        return this.get('type') === 'super-admin';
    }
}

export default User;
