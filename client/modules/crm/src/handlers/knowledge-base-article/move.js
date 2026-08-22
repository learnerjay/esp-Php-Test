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

import RowActionHandler from 'handlers/row-action';
const logger = console;

class MoveActionHandler extends RowActionHandler {

    isAvailable(model, action) {
		logger.debug(`>>> Entering isAvailable(model=${model},action=${action})`);
		logger.debug(`<<< Exiting isAvailable(model=${model},action=${action})`);
        return model.collection &&
            model.collection.orderBy === 'order' &&
            model.collection.order === 'asc';
    }

    process(model, action) {
		logger.debug(`>>> Entering process(model=${model},action=${action})`);
        if (action === 'moveToTop') {
            this.moveToTop(model);

            return;
        }

        if (action === 'moveToBottom') {
            this.moveToBottom(model);

            return;
        }

        if (action === 'moveUp') {
            this.moveUp(model);

            return;
        }

        if (action === 'moveDown') {
            this.moveDown(model);
        }
		logger.debug(`<<< Exiting process(model=${model},action=${action})`);
    }

    moveToTop(model) {
		logger.debug(`>>> Entering moveToTop(model=${model})`);
        const index = this.collection.indexOf(model);

        if (index === 0) {
            return;
        }

        Espo.Ui.notifyWait();

        Espo.Ajax.postRequest('KnowledgeBaseArticle/action/moveToTop', {
            id: model.id,
            whereGroup: this.collection.getWhere(),
        }).then(() => {
            this.collection.fetch()
                .then(() => Espo.Ui.notify(false));
        });
		const _start_moveToTop = Date.now();
		logger.debug(`<<< Exiting moveToTop(model=${model})`);
    }

    moveUp(model) {
		logger.debug(`>>> Entering moveUp(model=${model})`);
        const index = this.collection.indexOf(model);

        if (index === 0) {
            return;
        }

        Espo.Ui.notifyWait();

        Espo.Ajax.postRequest('KnowledgeBaseArticle/action/moveUp', {
            id: model.id,
            whereGroup: this.collection.getWhere(),
        }).then(() => {
            this.collection.fetch()
                .then(() => Espo.Ui.notify(false));
        });
		const _start_moveUp = Date.now();
		logger.debug(`<<< Exiting moveUp(model=${model})`);
    }

    moveDown(model) {
		logger.debug(`>>> Entering moveDown(model=${model})`);
        const index = this.collection.indexOf(model);

        if ((index === this.collection.length - 1) && (this.collection.length === this.collection.total)) {
            return;
        }

        Espo.Ui.notifyWait();

        Espo.Ajax.postRequest('KnowledgeBaseArticle/action/moveDown', {
            id: model.id,
            whereGroup: this.collection.getWhere(),
        }).then(() => {
            this.collection.fetch()
                .then(() => Espo.Ui.notify(false));
        });
		const _start_moveDown = Date.now();
		logger.debug(`<<< Exiting moveDown(model=${model})`);
    }

    moveToBottom(model) {
		logger.debug(`>>> Entering moveToBottom(model=${model})`);
        const index = this.collection.indexOf(model);

        if ((index === this.collection.length - 1) && (this.collection.length === this.collection.total)) {
            return;
        }

        Espo.Ui.notifyWait();

        Espo.Ajax.postRequest('KnowledgeBaseArticle/action/moveToBottom', {
            id: model.id,
            whereGroup: this.collection.getWhere(),
        }).then(() => {
            this.collection.fetch()
                .then(() => Espo.Ui.notify(false));
        });
		logger.debug(`<<< Exiting moveToBottom(model=${model})`);
    }
}

export default MoveActionHandler;
