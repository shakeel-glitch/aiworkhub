pipeline {
    agent any

    tools {
        nodejs 'NodeJS-22'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Test') {
            steps {
                sh 'npm test'
            }
        }

        stage('Type Check') {
            steps {
                sh 'npm run typecheck'
            }
        }

        stage('Build') {
            steps {
                sh 'npm run build'
            }
        }

        stage('Approve Deployment') {
            when {
                branch 'main'
            }
            steps {
                input message: 'CI passed. Approve AI WorkHub deployment?',
                      ok: 'Approve Deployment'
            }
        }

        stage('Deploy to VPS') {
            when {
                branch 'main'
            }
            steps {
                withCredentials([
                    sshUserPrivateKey(
                        credentialsId: 'aiworkhub-vps-ssh',
                        keyFileVariable: 'SSH_KEY',
                        usernameVariable: 'SSH_USER'
                    )
                ]) {
                    sh '''
                        ssh -i "$SSH_KEY" \
                          -o BatchMode=yes \
                          -o StrictHostKeyChecking=no \
                          "$SSH_USER@172.17.0.1" \
                          " /usr/local/bin/deploy-aiworkhub.sh "
                    '''
                }
            }
        }
    }
}
