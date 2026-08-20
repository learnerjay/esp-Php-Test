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

import Controller from 'controller';
const logger = console;

class StreamController extends Controller {

    defaultAction = 'index'

    // noinspection JSUnusedGlobalSymbols
    actionIndex() {
		logger.debug('>>> Entering actionIndex()');
        const key = 'index';
        const isReturn = this.getRouter().backProcessed;
		logger.warn(`actionIndex(): key → ${key}`);
		logger.debug(`actionIndex(): isReturn → ${isReturn}`);

        if (!isReturn) {
            this.clearStoredMainView(key);
			logger.debug('<<< Exiting actionIndex()');
        }

        this.main('views/stream', {displayTitle: true}, undefined, {
            key: key,
            useStored: isReturn,
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionPosts() {
		logger.debug('>>> Entering actionPosts()');
        const key = 'index';
        const isReturn = this.getRouter().backProcessed;
		logger.warn(`actionPosts(): key → ${key}`);
		logger.debug(`actionPosts(): isReturn → ${isReturn}`);

        if (!isReturn) {
            this.clearStoredMainView(key);
			logger.debug('<<< Exiting actionPosts()');
        }

        this.main('views/stream', {displayTitle: true, filter: 'posts'}, undefined, {
            key: key,
            useStored: isReturn,
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionUpdates() {
		logger.debug('>>> Entering actionUpdates()');
        const key = 'index';
        const isReturn = this.getRouter().backProcessed;
		logger.warn(`actionUpdates(): key → ${key}`);
		logger.debug(`actionUpdates(): isReturn → ${isReturn}`);

        if (!isReturn) {
            this.clearStoredMainView(key);
			logger.debug('<<< Exiting actionUpdates()');
        }

        this.main('views/stream', {displayTitle: true, filter: 'updates'}, undefined, {
            key: key,
            useStored: isReturn,
        });
    }
}

export default StreamController;
