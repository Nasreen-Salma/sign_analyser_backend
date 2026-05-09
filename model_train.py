import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

# 1. Loads or creates a dataset for this project
# We will generate a synthetic dataset representing signature features
# Class 0: Genuine, Class 1: Forged
def generate_synthetic_signature_data(n_samples=1000):
    """
    Generates synthetic 'signature features'.
    In a real app, these would be HOG features, SIFT, or topological descriptors.
    Here we use 64 features (8x8 grid representation).
    """
    np.random.seed(42)
    
    # Genuine signatures: clustered around a specific 'style' pattern
    # Let's say a specific diagonal pattern is 'genuine'
    style_pattern = np.eye(8).flatten() * 10
    genuine_data = style_pattern + np.random.normal(0, 2, (n_samples // 2, 64))
    genuine_labels = np.zeros(n_samples // 2)
    
    # Forged signatures: either noise or a different pattern
    # Forgeries are often less consistent or attempt to mimic but fail on variance
    forged_data = np.random.normal(5, 5, (n_samples // 2, 64))
    forged_labels = np.ones(n_samples // 2)
    
    X = np.vstack((genuine_data, forged_data))
    y = np.hstack((genuine_labels, forged_labels))
    return X, y

def train():
    # Load dataset
    print("Generating synthetic signature feature data...")
    X, y = generate_synthetic_signature_data()
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # 2. Trains a scikit-learn model
    print("Training Random Forest Classifier...")
    # Random Forest is robust for distinguishing between these types of patterns
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    
    # 3. Saves the trained model as model.pkl using joblib
    print("Saving model to model.pkl...")
    joblib.dump(model, 'model.pkl')
    
    # 4. Prints accuracy at the end
    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Training Complete. Accuracy on test set: {acc:.4f}")

if __name__ == "__main__":
    train()
