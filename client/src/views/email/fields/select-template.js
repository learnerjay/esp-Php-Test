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

import LinkFieldView from 'views/fields/link';
const logger = console;

export default class extends LinkFieldView {

    editTemplate = 'email/fields/select-template/edit'

    foreignScope = 'EmailTemplate'

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.on('change', () => {
            const id = this.model.get(this.idName);
			logger.debug(`setup(): id → ${id}`);

            if (id) {
                this.loadTemplate(id);
				logger.debug('<<< Exiting setup()');
            }
        });
    }

    getSelectPrimaryFilterName() {
		logger.debug('>>> Entering getSelectPrimaryFilterName()');
		logger.debug('<<< Exiting getSelectPrimaryFilterName()');
        return 'actual';
    }

    loadTemplate(id) {
		logger.debug(`>>> Entering loadTemplate(id=${id})`);
        let to = this.model.get('to') || '';
        let emailAddress = null;
		logger.debug(`loadTemplate(id=${id}): emailAddress → ${emailAddress}`);

        to = to.trim();
		logger.debug(`loadTemplate(id=${id}): to → ${to}`);

        if (to) {
            emailAddress = to.split(';')[0].trim();
        }

        Espo.Ajax
            .postRequest(`EmailTemplate/${id}/prepare`, {
                emailAddress: emailAddress,
                parentType: this.model.get('parentType'),
                parentId: this.model.get('parentId'),
                relatedType: this.model.get('relatedType'),
                relatedId: this.model.get('relatedId'),
            })
            .then(data => {
                this.model.trigger('insert-template', data);

                this.emptyField();
            })
            .catch(() => {
                this.emptyField();
            });
			logger.debug(`<<< Exiting loadTemplate(id=${id})`);
    }

    /**
     * @private
     */
    emptyField() {
		logger.debug('>>> Entering emptyField()');
        this.model.set(this.idName, null);
        this.model.set(this.nameName, null);
		logger.debug('<<< Exiting emptyField()');
    }
}
