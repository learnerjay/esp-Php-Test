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

import View from 'view';
const logger = console;

class ClearCacheView extends View {

    template = 'clear-cache'

    el = '> body'

    events = {
        /** @this ClearCacheView */
        'click .action[data-action="clearLocalCache"]': function () {
			logger.debug('>>> Entering function()');
			logger.debug('<<< Exiting function()');
            this.clearLocalCache();
        },
        /** @this ClearCacheView */
        'click .action[data-action="returnToApplication"]': function () {
            this.returnToApplication();
        }
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            cacheIsEnabled: !!this.options.cache
        };
    }

    clearLocalCache() {
		logger.debug('>>> Entering clearLocalCache()');
        this.options.cache.clear();

        this.$el.find('.action[data-action="clearLocalCache"]').remove();
        this.$el.find('.message-container').removeClass('hidden');
        this.$el.find('.message-container span').html(this.translate('Cache has been cleared'));
        this.$el.find('.action[data-action="returnToApplication"]').removeClass('hidden');
		logger.debug('<<< Exiting clearLocalCache()');
    }

    returnToApplication() {
		logger.debug('>>> Entering returnToApplication()');
        this.getRouter().navigate('', {trigger: true});
		logger.debug('<<< Exiting returnToApplication()');
    }
}

export default ClearCacheView;
