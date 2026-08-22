const logger = console;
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

define('crm:views/contact/fields/account', ['views/fields/link'], function (Dep) {
logger.debug(`>>> Entering define(getAttributeList=${getAttributeList})`);

    return Dep.extend({

        getAttributeList: function () {
			logger.debug('>>> Entering getAttributeList()');
            var list = Dep.prototype.getAttributeList.call(this);

			logger.debug(`getAttributeList(): list → ${list}`);
            list.push('accountIsInactive');

			logger.debug('<<< Exiting getAttributeList()');
            return list;
        },

        afterRender: function () {
			logger.debug('>>> Entering afterRender()');
            Dep.prototype.afterRender.call(this);
			logger.debug(`<<< Exiting define(getAttributeList=${getAttributeList})`);

            if (this.mode === 'list' || this.mode === 'detail') {
                if (this.model.get('accountIsInactive')) {
                    this.$el.find('a').css('textDecoration', 'line-through');
					logger.debug('<<< Exiting afterRender()');
                }
            }
        },
    });
});
