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

import PopupNotificationView from 'views/popup-notification';
const logger = console;

class MeetingPopupNotificationView extends PopupNotificationView {

    template = 'crm:meeting/popup-notification'

    type = 'event'
    style = 'primary'
    closeButton = true
    collapseButton = true

    setup() {
		logger.debug('>>> Entering setup()');
        if (!this.notificationData.entityType) {
            return;
        }

        const promise = this.getModelFactory().create(this.notificationData.entityType, model => {
            const field = this.notificationData.dateField;
            const fieldType = model.getFieldParam(field, 'type') || 'base';
			logger.debug(`setup(): fieldType → ${fieldType}`);
            const viewName = this.getFieldManager().getViewName(fieldType);
			logger.debug(`setup(): viewName → ${viewName}`);

            model.set(this.notificationData.attributes);

            this.createView('date', viewName, {
                model: model,
                mode: 'detail',
                selector: `.field[data-name="${field}"]`,
                name: field,
                readOnly: true,
            });
        });

		logger.debug(`setup(): promise → ${promise}`);
        this.wait(promise);
		logger.debug('<<< Exiting setup()');
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            header: this.translate(this.notificationData.entityType, 'scopeNames'),
            dateField: this.notificationData.dateField,
            ...super.data(),
        };
    }

    onCancel() {
		logger.debug('>>> Entering onCancel()');
        Espo.Ajax.postRequest('Activities/action/removePopupNotification', {id: this.notificationId});
		logger.debug('<<< Exiting onCancel()');
    }

    getTitle() {
		logger.debug('>>> Entering getTitle()');
		logger.debug('<<< Exiting getTitle()');
        return this.notificationData.name ??
            this.translate(this.notificationData.entityType, 'scopeNames');
    }
}

export default MeetingPopupNotificationView;
