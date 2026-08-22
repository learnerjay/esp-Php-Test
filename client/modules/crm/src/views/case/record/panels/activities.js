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

define('crm:views/case/record/panels/activities', ['crm:views/record/panels/activities'], function (Dep) {
logger.debug(`>>> Entering define(getComposeEmailAttributes=${getComposeEmailAttributes})`);

    return Dep.extend({

        getComposeEmailAttributes: function (scope, data, callback) {
			logger.debug(`>>> Entering getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback})`);
            data = data || {};

			logger.debug(`getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback}): data → ${data}`);
            Espo.Ui.notifyWait();

            Dep.prototype.getComposeEmailAttributes.call(this, scope, data, attributes => {
                attributes.name = '[#' + this.model.get('number') + '] ' + this.model.get('name');

                Espo.Ajax.getRequest('Case/action/emailAddressList?id=' + this.model.id).then(list => {
                    attributes.to = '';
					logger.debug(`define(getComposeEmailAttributes=${getComposeEmailAttributes}): attributes.to → ${attributes.to}`);
					logger.debug(`define(getComposeEmailAttributes=${getComposeEmailAttributes}): attributes.nameHash → ${attributes.nameHash}`);
                    attributes.cc = '';
					logger.debug(`define(getComposeEmailAttributes=${getComposeEmailAttributes}): attributes.cc → ${attributes.cc}`);
                    attributes.nameHash = {};

					logger.debug(`getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback}): attributes.to → ${attributes.to}`);
					logger.debug(`getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback}): attributes.cc → ${attributes.cc}`);
					logger.debug(`getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback}): attributes.nameHash → ${attributes.nameHash}`);
                    list.forEach((item, i) => {
                        if (i === 0) {
                            attributes.to += item.emailAddress + ';';
                        } else {
                            attributes.cc += item.emailAddress + ';';
                        }

                        attributes.nameHash[item.emailAddress] = item.name;
                    });

                    Espo.Ui.notify(false);

                    callback.call(this, attributes);
                });
            })
        },
    });
});
